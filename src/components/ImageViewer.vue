<template>
  <div class="container">
    <div class="header">
      <h1>🌳 动态图片树</h1>
      <p>自动读取文件夹结构和图片</p>
    </div>

    <div class="breadcrumb">
      <div class="breadcrumb-nav">
        <span @click="navigateTo('')" class="breadcrumb-item">📍 主页</span>
        <template v-for="(part, index) in pathParts" :key="index">
          <span class="separator">/</span>
          <span 
            @click="navigateTo(pathParts.slice(0, index + 1).join('/'))"
            class="breadcrumb-item"
          >
            {{ part }}
          </span>
        </template>
      </div>
      <div class="action-buttons">
        <button class="help-btn" @click="showShortcuts = true" title="快捷键说明">
          ⌨️ 快捷键
        </button>
        <button class="refresh-btn" @click="fetchData" :disabled="loading">
          <span class="refresh-icon" :class="{ spinning: loading }">🔄</span>
          刷新
        </button>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="error" class="error">
      <h2>❌ 加载失败</h2>
      <p>{{ error }}</p>
    </div>

    <div v-else class="content">
      <!-- 子文件夹 -->
      <div v-if="folders.length > 0" class="section">
        <h2 class="section-title">📂 文件夹 ({{ folders.length }})</h2>
        <div class="folder-grid">
          <div 
            v-for="folder in folders" 
            :key="folder.path"
            class="folder-card"
            @click="navigateTo(folder.path)"
          >
            <div class="folder-icon">📂</div>
            <div class="folder-name">{{ folder.name }}</div>
          </div>
        </div>
      </div>

      <!-- 图片 -->
      <div v-if="images.length > 0" class="section">
        <h2 class="section-title">🖼️ 图片 ({{ images.length }})</h2>
        <div class="image-grid">
          <div 
            v-for="image in images" 
            :key="image.path"
            class="image-card"
            @click="openImage(image)"
          >
            <img :src="image.url" :alt="image.name" loading="lazy">
            <div class="image-name">{{ image.name }}</div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="folders.length === 0 && images.length === 0" class="empty-state">
        <h2>📭 空文件夹</h2>
        <p>这个文件夹中没有图片或子文件夹</p>
      </div>
    </div>

    <!-- 图片预览模态框 -->
    <div v-if="selectedImage" class="modal" @click="closeImage">
      <div class="modal-content" @click.stop>
        <button class="close-btn" @click="closeImage">✕</button>
        <img 
          :src="selectedImage.url" 
          :alt="selectedImage.name"
          @load="onImageLoad"
          ref="modalImage"
        >
        <div class="modal-footer">
          <div class="image-info-name">{{ selectedImage.name }}</div>
          <div v-if="imageDimensions" class="image-info-size">
            尺寸: {{ imageDimensions.width }} × {{ imageDimensions.height }} px
          </div>
        </div>
      </div>
    </div>

    <!-- 快捷键说明弹窗 -->
    <div v-if="showShortcuts" class="modal" @click="showShortcuts = false">
      <div class="shortcuts-modal" @click.stop>
        <div class="shortcuts-header">
          <h2>⌨️ 快捷键说明</h2>
          <button class="close-btn" @click="showShortcuts = false">✕</button>
        </div>
        <div class="shortcuts-content">
          <div class="shortcut-item">
            <div class="shortcut-key">ESC</div>
            <div class="shortcut-desc">返回上一级文件夹</div>
          </div>
          <div class="shortcut-item">
            <div class="shortcut-key">R</div>
            <div class="shortcut-desc">刷新当前页面</div>
          </div>
        </div>
        <div class="shortcuts-footer">
          <button class="ok-btn" @click="showShortcuts = false">知道了</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const folders = ref([]);
const images = ref([]);
const loading = ref(false);
const error = ref(null);
const selectedImage = ref(null);
const imageDimensions = ref(null);
const modalImage = ref(null);
const showShortcuts = ref(false);

const currentPath = computed(() => {
  const path = route.params.pathMatch;
  return Array.isArray(path) ? path.join('/') : (path || '');
});

const pathParts = computed(() => {
  const path = currentPath.value;
  return path ? path.split('/').filter(Boolean) : [];
});

const fetchData = async () => {
  loading.value = true;
  error.value = null;

  try {
    const response = await fetch(`http://localhost:11134/api/browse?path=${encodeURIComponent(currentPath.value)}`);
    if (!response.ok) throw new Error('获取数据失败');
    
    const data = await response.json();
    
    // 如果在主页，应用文件夹排序
    if (currentPath.value === '') {
      const folderOrder = getFolderOrder();
      folders.value = sortFolders(data.folders, folderOrder);
    } else {
      folders.value = data.folders;
    }
    
    images.value = data.images;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const getFolderOrder = () => {
  const stored = localStorage.getItem('folderOrder');
  return stored ? JSON.parse(stored) : [];
};

const saveFolderOrder = (order) => {
  localStorage.setItem('folderOrder', JSON.stringify(order));
};

const sortFolders = (folders, order) => {
  if (order.length === 0) return folders;
  
  const sorted = [...folders];
  sorted.sort((a, b) => {
    const indexA = order.indexOf(a.name);
    const indexB = order.indexOf(b.name);
    
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });
  
  return sorted;
};

const updateFolderOrder = (folderName) => {
  const order = getFolderOrder();
  const index = order.indexOf(folderName);
  
  if (index > -1) {
    order.splice(index, 1);
  }
  
  order.unshift(folderName);
  saveFolderOrder(order);
};

const navigateTo = (path) => {
  // 如果从主页点击文件夹，更新排序
  if (currentPath.value === '' && path) {
    const folderName = path.split('/')[0];
    updateFolderOrder(folderName);
  }
  router.push('/' + path);
};

const openImage = (image) => {
  selectedImage.value = image;
  imageDimensions.value = null;
};

const closeImage = () => {
  selectedImage.value = null;
  imageDimensions.value = null;
};

const onImageLoad = () => {
  if (modalImage.value) {
    imageDimensions.value = {
      width: modalImage.value.naturalWidth,
      height: modalImage.value.naturalHeight
    };
  }
};

const goBack = () => {
  const parts = pathParts.value;
  if (parts.length > 0) {
    const parentPath = parts.slice(0, -1).join('/');
    navigateTo(parentPath);
  }
};

const handleKeyPress = (event) => {
  // 如果正在显示图片预览或快捷键弹窗，不处理快捷键
  if (selectedImage.value || showShortcuts.value) {
    if (event.key === 'Escape') {
      if (selectedImage.value) {
        closeImage();
      } else if (showShortcuts.value) {
        showShortcuts.value = false;
      }
    }
    return;
  }

  if (event.key === 'Escape') {
    goBack();
  } else if (event.key === 'r' || event.key === 'R') {
    fetchData();
  }
};

watch(() => currentPath.value, fetchData);

onMounted(() => {
  fetchData();
  window.addEventListener('keydown', handleKeyPress);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyPress);
});
</script>

<style scoped>
.container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  text-align: center;
  color: white;
  margin-bottom: 30px;
}

.header h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
}

.breadcrumb {
  background: rgba(255,255,255,0.08);
  padding: 15px 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  color: white;
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 15px;
  border: 1px solid rgba(255,255,255,0.1);
}

.breadcrumb-nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.action-buttons {
  display: flex;
  gap: 10px;
  align-items: center;
}

.help-btn,
.refresh-btn {
  background: rgba(255,255,255,0.15);
  color: white;
  border: 1px solid rgba(255,255,255,0.2);
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.3s;
  font-weight: 500;
}

.help-btn:hover,
.refresh-btn:hover:not(:disabled) {
  background: rgba(255,255,255,0.25);
  transform: translateY(-1px);
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.refresh-icon {
  display: inline-block;
  font-size: 1rem;
}

.refresh-icon.spinning {
  animation: spin 1s linear infinite;
}

.breadcrumb-item {
  cursor: pointer;
  transition: opacity 0.3s;
  padding: 5px 8px;
  border-radius: 5px;
}

.breadcrumb-item:hover {
  background: rgba(255,255,255,0.1);
}

.separator {
  margin: 0 5px;
  opacity: 0.6;
}

.loading, .error, .empty-state {
  text-align: center;
  color: white;
  padding: 60px 20px;
  background: rgba(255,255,255,0.08);
  border-radius: 15px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255,255,255,0.1);
}

.spinner {
  border: 4px solid rgba(255,255,255,0.3);
  border-top: 4px solid white;
  border-radius: 50%;
  width: 50px;
  height: 50px;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.content {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.section {
  background: rgba(30,30,46,0.95);
  border-radius: 15px;
  padding: 25px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
}

.section-title {
  font-size: 1.5rem;
  margin-bottom: 20px;
  color: #e0e0e0;
}

.folder-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 15px;
}

.folder-card {
  background: linear-gradient(135deg, #2d4059 0%, #3e5c76 100%);
  border-radius: 12px;
  padding: 25px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  color: white;
  border: 1px solid rgba(255,255,255,0.15);
}

.folder-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 15px rgba(0,0,0,0.2);
}

.folder-icon {
  font-size: 3rem;
  margin-bottom: 10px;
}

.folder-name {
  font-size: 1rem;
  font-weight: 600;
  word-break: break-word;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.image-card {
  background: #2a2a3e;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
}

.image-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.15);
}

.image-card img {
  width: 100%;
  height: 200px;
  object-fit: contain;
  display: block;
  background: #e8e8e8;
  padding: 10px;
}

.image-name {
  padding: 12px;
  font-size: 0.9rem;
  color: #d0d0d0;
  word-break: break-word;
  background: rgba(0,0,0,0.3);
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  background: white;
  border-radius: 15px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.3);
}

.modal-content img {
  max-width: 100%;
  max-height: calc(90vh - 60px);
  display: block;
  margin: 0 auto;
}

.close-btn {
  position: absolute;
  top: 15px;
  right: 15px;
  background: rgba(0,0,0,0.6);
  color: white;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 1.5rem;
  cursor: pointer;
  transition: all 0.3s;
  z-index: 10;
}

.close-btn:hover {
  background: rgba(0,0,0,0.8);
  transform: rotate(90deg);
}

.modal-footer {
  padding: 15px 20px;
  background: #2a2a3e;
  color: #e0e0e0;
}

.image-info-name {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 1rem;
}

.image-info-size {
  font-size: 0.9rem;
  color: #a0a0a0;
  font-family: 'Courier New', monospace;
}

.shortcuts-modal {
  background: #2a2a3e;
  border-radius: 15px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,255,255,0.1);
  overflow: hidden;
}

.shortcuts-header {
  background: linear-gradient(135deg, #2d4059 0%, #3e5c76 100%);
  padding: 20px 25px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: white;
}

.shortcuts-header h2 {
  margin: 0;
  font-size: 1.5rem;
}

.shortcuts-header .close-btn {
  position: static;
  background: rgba(255,255,255,0.2);
  width: 35px;
  height: 35px;
  font-size: 1.2rem;
}

.shortcuts-header .close-btn:hover {
  background: rgba(255,255,255,0.3);
}

.shortcuts-content {
  padding: 30px 25px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.shortcut-item {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 15px;
  background: rgba(255,255,255,0.05);
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.1);
}

.shortcut-key {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 1rem;
  min-width: 80px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  font-family: 'Courier New', monospace;
}

.shortcut-desc {
  color: #e0e0e0;
  font-size: 1rem;
  flex: 1;
}

.shortcuts-footer {
  padding: 20px 25px;
  background: rgba(0,0,0,0.2);
  display: flex;
  justify-content: center;
}

.ok-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 40px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.ok-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
</style>
