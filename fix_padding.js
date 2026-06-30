const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\sulfi\\OneDrive\\Desktop\\BrainMindz\\Updated Indian Tribe\\Indian_tribe_Frontend';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'index.html' && f !== 'index - Copy.html');

for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    // First let's check if it already has the padding update to avoid double adding
    if (content.includes('.modal-wishlist-main table th {') && content.includes('padding: 12px 24px !important;')) {
        continue;
    }

    const regex1 = /\.modal-cart-main table th,\s*\.modal-wishlist-main table th \{\s*font-size: 11px;\s*text-transform: uppercase;\s*color: #888;\s*letter-spacing: 1px;\s*padding: 12px 0;\s*border-bottom: 1px solid #f5f5f5;\s*\}/g;
    
    const replace1 = `.modal-cart-main table th,
        .modal-wishlist-main table th {
            font-size: 11px;
            text-transform: uppercase;
            color: #888;
            letter-spacing: 1px;
            padding: 12px 0;
            border-bottom: 1px solid #f5f5f5;
        }
        .modal-wishlist-main table th {
            padding: 12px 24px !important;
        }`;

    const regex2 = /\.modal-cart-main table td,\s*\.modal-wishlist-main table td \{\s*padding: 15px 0;\s*\}/g;
    
    const replace2 = `.modal-cart-main table td,
        .modal-wishlist-main table td {
            padding: 15px 0;
        }
        .modal-wishlist-main table td {
            padding: 15px 24px !important;
        }`;

    let newContent = content.replace(regex1, replace1).replace(regex2, replace2);
    
    if (content !== newContent) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log('Updated ' + file);
    }
}
