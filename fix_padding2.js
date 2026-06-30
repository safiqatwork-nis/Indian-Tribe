const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\sulfi\\OneDrive\\Desktop\\BrainMindz\\Updated Indian Tribe\\Indian_tribe_Frontend';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'index.html' && f !== 'index - Copy.html');

for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    const regex = /\.cart-scroll-container,\s*#wishlist-product-list\s*\{\s*flex: 1 !important;\s*overflow-y: auto !important;\s*padding: 20px !important;\s*\}/g;
    
    const replace = `.cart-scroll-container {
            flex: 1 !important;
            overflow-y: auto !important;
            padding: 20px !important;
        }
        #wishlist-product-list {
            flex: 1 !important;
            overflow-y: auto !important;
        }`;

    let newContent = content.replace(regex, replace);
    
    // Also, handle the case where it might be formatted slightly differently if they were already split
    
    if (content !== newContent) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log('Fixed tbody padding in ' + file);
    }
}
