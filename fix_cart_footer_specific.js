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

const replacementHTML = `<!-- FOOTER -->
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

for (const file of targetFiles) {
    console.log("Processing", file);
    const filePath = path.join(dir, file);
    if (!fs.existsSync(filePath)) {
        console.log("File not found:", file);
        continue;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');

    // Find the cart modal main block
    const cartMainIndex = content.indexOf('class="modal-cart-main');
    if (cartMainIndex === -1) {
        console.log("No cart modal main found in", file);
        continue;
    }

    // Find the footer comment inside cart modal main
    const footerStartIndex = content.indexOf('<!-- FOOTER -->', cartMainIndex);
    if (footerStartIndex === -1) {
        console.log("No footer comment found in cart modal main of", file);
        continue;
    }

    // Find the end of the footer-modal div
    const footerDivStart = content.indexOf('class="footer-modal', footerStartIndex);
    if (footerDivStart === -1) {
        console.log("No footer modal div found in", file);
        continue;
    }

    let endOfFooterDiv = -1;
    let searchStr1 = "OR CONTINUE SHOPPING";
    let searchStr2 = "Or continue shopping";
    
    let continueStrIndex = content.indexOf(searchStr1, footerDivStart);
    if(continueStrIndex === -1) {
        continueStrIndex = content.indexOf(searchStr2, footerDivStart);
    }

    if (continueStrIndex !== -1) {
        let pos = continueStrIndex;
        // The first closing div closes the text-button-uppercase container
        // The second closing div closes the footer-modal container
        for (let i = 0; i < 2; i++) {
            pos = content.indexOf('</div>', pos + 1);
        }
        if (pos !== -1) {
            endOfFooterDiv = pos + 6; // Include the </div>
        }
    }

    if (endOfFooterDiv !== -1 && endOfFooterDiv > footerStartIndex) {
        const oldFooter = content.substring(footerStartIndex, endOfFooterDiv);
        
        let newContent = content.substring(0, footerStartIndex) + replacementHTML + content.substring(endOfFooterDiv);
        
        if (content !== newContent) {
            fs.writeFileSync(filePath, newContent, 'utf8');
            console.log("--> Successfully updated footer in", file);
        } else {
            console.log("--> Already had the exact new footer in", file);
        }
    } else {
        console.log("Could not find end of footer in", file);
    }
}
