const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// Get the app data directory
const getStoragePath = () => {
  const userDataPath = app.getPath('userData');
  const storageDir = path.join(userDataPath, 'multidesk-data');
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  
  return storageDir;
};

// Read a txt file
const readFile = (filename) => {
  try {
    const filePath = path.join(getStoragePath(), filename);
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf-8');
    }
    return null;
  } catch (error) {
    console.error(`Error reading file ${filename}:`, error);
    return null;
  }
};

// Write to a txt file
const writeFile = (filename, content) => {
  try {
    const filePath = path.join(getStoragePath(), filename);
    fs.writeFileSync(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    console.error(`Error writing file ${filename}:`, error);
    return false;
  }
};

// Delete a file
const deleteFile = (filename) => {
  try {
    const filePath = path.join(getStoragePath(), filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error deleting file ${filename}:`, error);
    return false;
  }
};

// Get all files in storage
const listFiles = () => {
  try {
    const storageDir = getStoragePath();
    return fs.readdirSync(storageDir);
  } catch (error) {
    console.error('Error listing files:', error);
    return [];
  }
};

module.exports = {
  readFile,
  writeFile,
  deleteFile,
  listFiles,
  getStoragePath
};
