const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\sulfi\\OneDrive\\Desktop\\BrainMindz\\Updated Indian Tribe\\Indian_tribe_Frontend';
const targetFiles = [
    'shop.html',
    'about.html',
    'privacy.html',
    'contact.html',
    'terms.html',
    'wishlist.html',
    'cart.html'
];

const exactIndexFooterHTML = `<!-- FOOTER -->
            <div class="footer-modal p-6 border-t bg-white border-line w-full">
                <div class="flex justify-between items-center mb-5">
                    <span class="text-title font-semibold text-black" style="font-size: 16px;">Subtotal</span>
                    <span id="mini-cart-subtotal" class="font-bold text-black" style="font-size: 18px;">₹0.00</span>
                </div>

                <a href="cart.html" class="w-full text-center uppercase text-white font-bold block transition-transform duration-300 hover:-translate-y-1" style="background-color: #228B22; letter-spacing: 0.5px; border-radius: 8px; padding: 14px 0;">
                    VIEW CART
                </a>

                <div class="continue mt-4 text-center cursor-pointer w-full" onclick="document.querySelector('.modal-cart-block').classList.remove('open')">
                    <span class="uppercase font-bold text-black border-none hover:text-[#228B22] transition-colors duration-300 pointer-events-auto" style="font-size: 13px; letter-spacing: 0.5px;">OR CONTINUE SHOPPING</span>
                </div>
            </div>`;


// The structure we want to completely replace is the <div class="modal-cart-block"> ... </div>
// Let's get the exact HTML from index.html for the ENTIRE modal-cart-block
let indexHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
let startBlock = indexHtml.indexOf('<div class="modal-cart-block">');
let endBlockStr = "</div>\n    </div>"; // Assuming standard structure

let endBlock = indexHtml.indexOf('    <script>', startBlock); 
let fullModalHTML = indexHtml.substring(startBlock, endBlock).trim() + '\n';


for (const file of targetFiles) {
    console.log("Processing", file);
    const filePath = path.join(dir, file);
    if (!fs.existsSync(filePath)) {
        console.log("File not found:", file);
        continue;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');

    // Find the cart modal main block in the target file
    const cartStart = content.indexOf('<div class="modal-cart-block">');
    if (cartStart === -1) {
        console.log("No modal-cart-block found in", file);
        continue;
    }

    // Need to accurately find the end of the modal-cart-block. 
    // Usually it's followed by a script tag or similar. We'll search for the next <script or <div that is top level, or just use substring matching if it's identical down to the script tags.
    // Let's look for the next <script> tag which commonly follows it across these template pages.
    let cartEnd = content.indexOf('    <script', cartStart);
    if(cartEnd === -1) {
       cartEnd = content.indexOf('<script', cartStart);
    }
    
    if (cartEnd !== -1) {
        // Double check this is actually the end of the modal. There should be two closing divs.
        let slice = content.substring(cartStart, cartEnd);
        
        let newContent = content.substring(0, cartStart) + fullModalHTML + "    " + content.substring(cartEnd);
        
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log("--> Successfully replaced entire modal-cart-block in", file);
    } else {
        console.log("Could not find end of modal block reliably in", file);
    }
}
