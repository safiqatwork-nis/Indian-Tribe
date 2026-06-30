const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\sulfi\\OneDrive\\Desktop\\BrainMindz\\Updated Indian Tribe\\Indian_tribe_Frontend';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !f.includes(' - Copy'));

let indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
let startBlock = indexHtml.indexOf('<div class="modal-cart-block">');
let endBlockStr = "</div>\n    </div>"; // Assuming standard structure
let endBlock = indexHtml.indexOf('    <script>', startBlock); 
let fullModalHTML = indexHtml.substring(startBlock, endBlock).trim() + '\n';


for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // 1. Ensure updated_shop gets the correct modal html
    if (file === 'updated_shop.html') {
        const cartStart = content.indexOf('<div class="modal-cart-block">');
        let cartEnd = content.indexOf('    <!-- Core Infrastructure -->', cartStart);
        if (cartEnd === -1) cartEnd = content.indexOf('    <script', cartStart);
        if (cartStart !== -1 && cartEnd !== -1) {
            content = content.substring(0, cartStart) + fullModalHTML + "    " + content.substring(cartEnd);
            changed = true;
        }
    }

    // 2. Fix CSS for .footer-modal to prevent it from collapsing/hiding
    const cssTarget1 = '.modal-cart-main > .footer-modal,';
    if (content.includes(cssTarget1) && !content.includes('flex-shrink: 0 !important;')) {
        content = content.replace(
            /(padding: 24px !important;\s*border-top: 1px solid rgba\(107, 142, 122, 0\.08\) !important;)/,
            "$1\n            flex-shrink: 0 !important;\n            margin-top: auto !important;"
        );
        changed = true;
    }
    
    // Also try the other variation without > just in case
    const cssTarget2 = '.modal-cart-main>.footer-modal,';
    if (content.includes(cssTarget2) && !content.includes('flex-shrink: 0 !important;')) {
        content = content.replace(
            /(padding: 24px !important;\s*border-top: 1px solid rgba\(107, 142, 122, 0\.08\) !important;)/,
            "$1\n            flex-shrink: 0 !important;\n            margin-top: auto !important;"
        );
        changed = true;
    }

    // 3. Fix CSS for .cart-scroll-container to allow scrolling
    if (content.includes('.cart-scroll-container') && !content.includes('min-height: 0 !important;')) {
        content = content.replace(
            /(flex: 1 !important;\s*overflow-y: auto !important;)/,
            "$1\n            min-height: 0 !important;"
        );
        changed = true;
    }

    if (changed) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log("Updated CSS / HTML layout fixes in", file);
    }
}
