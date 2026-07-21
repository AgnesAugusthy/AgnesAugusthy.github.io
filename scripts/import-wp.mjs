import { XMLParser } from 'fast-xml-parser';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import fs from 'fs';
import path from 'path';
import { Buffer } from 'buffer';

// Directories
const importDir = fs.existsSync('./.wp-import') ? './.wp-import' : './import';
const xmlFile = path.join(importDir, 'agnesa.WordPress.2026-07-17.xml');
const uploadsDir = path.join(importDir, 'uploads');
const articlesOutDir = './src/content/articles';
const portfolioOutDir = './src/content/portfolio';
const publicImagesDir = './public/images';

// Ensure output dirs exist
[articlesOutDir, portfolioOutDir, path.join(publicImagesDir, 'articles'), path.join(publicImagesDir, 'portfolio')].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Setup Turndown
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced'
});
turndownService.use(gfm);

async function downloadImage(url, destPath) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = await res.arrayBuffer();
    fs.writeFileSync(destPath, Buffer.from(buffer));
    return true;
  } catch (err) {
    console.warn(`[Warning] Failed to download ${url}: ${err.message}`);
    return false;
  }
}

function sanitizeFileName(fileName) {
  const ext = path.extname(fileName);
  const base = path.basename(fileName, ext);
  const kebabBase = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  return `${kebabBase || 'image'}${ext.toLowerCase()}`;
}

async function parseWordPressExport() {
  if (!fs.existsSync(xmlFile)) {
    console.error(`Error: XML file not found at ${xmlFile}`);
    process.exit(1);
  }

  const xmlData = fs.readFileSync(xmlFile, 'utf8');
  
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    cdataPropName: '__cdata',
    isArray: (name) => {
      return ['item', 'wp:postmeta'].indexOf(name) !== -1;
    }
  });

  const parsed = parser.parse(xmlData);
  const items = parsed.rss?.channel?.item || [];

  console.log(`Found ${items.length} total items in WordPress export.`);

  // Helper to extract CDATA strings safely
  const getStr = (val) => val && typeof val === 'object' ? val.__cdata : (val || '');

  // First, map all attachments by their post_id
  const attachments = new Map();
  items.forEach(item => {
    const postType = getStr(item['wp:post_type']);
    if (postType === 'attachment') {
      const postId = item['wp:post_id'];
      let filePath = '';
      let urlPath = getStr(item['wp:attachment_url']);

      if (item['wp:postmeta']) {
        const metaArray = Array.isArray(item['wp:postmeta']) ? item['wp:postmeta'] : [item['wp:postmeta']];
        const fileMeta = metaArray.find(m => m && getStr(m['wp:meta_key']) === '_wp_attached_file');
        if (fileMeta && fileMeta['wp:meta_value']) {
           filePath = getStr(fileMeta['wp:meta_value']);
        }
      }
      if (!filePath && urlPath) {
         if (typeof urlPath === 'string') {
           filePath = urlPath.split('/uploads/').pop();
         }
      }
      if (postId && filePath) {
        attachments.set(postId.toString(), { filePath, urlPath });
      }
    }
  });

  console.log(`Mapped ${attachments.size} attachments.`);

  let articleCount = 0;
  let portfolioCount = 0;

  for (const item of items) {
    const postType = getStr(item['wp:post_type']);
    const status = getStr(item['wp:status']);
    
    // Only process published posts/portfolio
    if (status !== 'publish' || (postType !== 'post' && postType !== 'rara-portfolio')) continue;

    const title = getStr(item.title);
    const rawPostName = getStr(item['wp:post_name']);
    const postName = rawPostName || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const date = getStr(item['wp:post_date']) ? getStr(item['wp:post_date']).split(' ')[0] : new Date().toISOString().split('T')[0];
    const typeFolder = postType === 'post' ? 'articles' : 'portfolio';
    
    let contentHtml = getStr(item['content:encoded']);
    
    // Find thumbnail
    let coverImagePath = '';
    if (item['wp:postmeta']) {
      const metaArray = Array.isArray(item['wp:postmeta']) ? item['wp:postmeta'] : [item['wp:postmeta']];
      const thumbMeta = metaArray.find(m => m && getStr(m['wp:meta_key']) === '_thumbnail_id');
      if (thumbMeta && thumbMeta['wp:meta_value']) {
        const thumbId = getStr(thumbMeta['wp:meta_value']);
        const attachmentData = attachments.get(thumbId.toString());
        
        if (attachmentData) {
          const sourcePath = path.join(uploadsDir, attachmentData.filePath.split('?')[0]);
          const originalFileName = path.basename(attachmentData.filePath).split('?')[0];
          const ext = path.extname(originalFileName);
          const fileName = `cover${ext.toLowerCase()}`; // Standardize cover image name
          
          const destDir = path.join(publicImagesDir, typeFolder, postName);
          if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
          const destPath = path.join(destDir, fileName);
          
          if (fs.existsSync(sourcePath)) {
            fs.copyFileSync(sourcePath, destPath);
            coverImagePath = `/images/${typeFolder}/${postName}/${fileName}`;
          } else if (attachmentData.urlPath) {
            console.log(`Downloading missing cover image: ${attachmentData.urlPath}`);
            const downloaded = await downloadImage(attachmentData.urlPath, destPath);
            if (downloaded) coverImagePath = `/images/${typeFolder}/${postName}/${fileName}`;
          }
        }
      }
    }

    // Process inline images in HTML
    const imgRegex = /src="([^"]+wp-content\/uploads\/[^"]+)"/g;
    let match;
    while ((match = imgRegex.exec(contentHtml)) !== null) {
      const fullUrl = match[1];
      const relativePath = fullUrl.split('/uploads/').pop();
      let originalFileName = path.basename(relativePath).split('?')[0];
      
      // Strip WordPress resolution suffixes (e.g., -1024x768)
      originalFileName = originalFileName.replace(/-\d+x\d+(?=\.[a-z]+$)/i, '');
      
      const fileName = sanitizeFileName(originalFileName);
      
      const destDir = path.join(publicImagesDir, typeFolder, postName);
      if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
      const destPath = path.join(destDir, fileName);
      const sourcePath = path.join(uploadsDir, relativePath.split('?')[0]);

      if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, destPath);
      } else {
        console.log(`Downloading inline image: ${fullUrl}`);
        await downloadImage(fullUrl, destPath);
      }
      
      // Replace URL in HTML before Turndown
      contentHtml = contentHtml.replace(fullUrl, `/images/${typeFolder}/${postName}/${fileName}`);
    }

    // Convert HTML to Markdown
    let markdown = '';
    try {
      markdown = turndownService.turndown(contentHtml);
    } catch (e) {
      console.warn(`Failed to convert markdown for ${postName}`, e.message);
      markdown = contentHtml; // fallback to raw
    }

    // Build Frontmatter
    let frontmatter = `---\n`;
    frontmatter += `title: "${title.replace(/"/g, '\\"')}"\n`;
    frontmatter += `date: ${date}\n`;
    if (coverImagePath) {
      frontmatter += `coverImage: "${coverImagePath}"\n`;
    }
    frontmatter += `---\n\n`;

    const fullContent = frontmatter + markdown;

    // Write file
    const outDir = postType === 'post' ? articlesOutDir : portfolioOutDir;
    const outFile = path.join(outDir, `${postName}.md`);
    
    fs.writeFileSync(outFile, fullContent, 'utf8');

    if (postType === 'post') articleCount++;
    if (postType === 'rara-portfolio') portfolioCount++;
  }

  console.log(`\nMigration Complete!`);
  console.log(`- Created ${articleCount} Articles`);
  console.log(`- Created ${portfolioCount} Portfolio Projects`);
}

parseWordPressExport().catch(console.error);
