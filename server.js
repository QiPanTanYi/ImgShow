import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 11134;

app.use(cors());
app.use('/imgshow', express.static(path.join(__dirname, 'imgshow')));

// 获取文件夹结构和图片
app.get('/api/browse', (req, res) => {
  const folderPath = req.query.path || '';
  const fullPath = path.join(__dirname, 'imgshow', folderPath);

  try {
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: '文件夹不存在' });
    }

    const items = fs.readdirSync(fullPath);
    const folders = [];
    const images = [];

    items.forEach(item => {
      const itemPath = path.join(fullPath, item);
      const stat = fs.statSync(itemPath);

      if (stat.isDirectory()) {
        folders.push({
          name: item,
          type: 'folder',
          path: folderPath ? `${folderPath}/${item}` : item
        });
      } else if (stat.isFile()) {
        const ext = path.extname(item).toLowerCase();
        if (['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.bmp'].includes(ext)) {
          images.push({
            name: item,
            type: 'image',
            path: folderPath ? `${folderPath}/${item}` : item,
            url: `/imgshow/${folderPath ? folderPath + '/' : ''}${item}`
          });
        }
      }
    });

    res.json({
      currentPath: folderPath,
      folders,
      images
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 后端服务器运行在 http://localhost:${PORT}`);
  console.log(`📁 图片目录: ${path.join(__dirname, 'imgshow')}`);
});
