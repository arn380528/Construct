const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

walkDir(path.join(__dirname, 'src/app'), function(filePath) {
  if (!filePath.endsWith('.tsx')) return;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;
  
  // Replace Alert.alert('Error', <message>)
  content = content.replace(/Alert\.alert\('Error',\s*([^)]+)\)/g, "Toast.show({ type: 'error', text1: 'Error', text2: $1 })");
  
  // Replace Alert.alert('Success', <message>)
  content = content.replace(/Alert\.alert\('Success',\s*([^)]+)\)/g, "Toast.show({ type: 'success', text1: 'Success', text2: $1 })");
  
  // Replace Alert.alert('Warning', <message>)
  content = content.replace(/Alert\.alert\('Warning',\s*([^)]+)\)/g, "Toast.show({ type: 'info', text1: 'Warning', text2: $1 })");
  
  // Replace Alert.alert('Upload Error', <message>)
  content = content.replace(/Alert\.alert\('Upload Error',\s*([^)]+)\)/g, "Toast.show({ type: 'error', text1: 'Upload Error', text2: $1 })");
  
  // Add Toast import if changed
  if (content !== originalContent) {
    if (!content.includes("import Toast")) {
      // Find the last import
      const lastImportIndex = content.lastIndexOf('import ');
      if (lastImportIndex !== -1) {
        const endOfLine = content.indexOf('\n', lastImportIndex);
        content = content.slice(0, endOfLine + 1) + "import Toast from 'react-native-toast-message';\n" + content.slice(endOfLine + 1);
      } else {
        content = "import Toast from 'react-native-toast-message';\n" + content;
      }
    }
    
    // Remove Alert import if not used anymore? Better to just leave it to not break anything if Alert is used for something else.
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated', filePath);
  }
});
