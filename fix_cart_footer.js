const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\sulfi\\OneDrive\\Desktop\\BrainMindz\\Updated Indian Tribe\\Indian_tribe_Frontend';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && !f.includes(' - Copy'));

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

for (const file of files) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Replace everything between <!-- FOOTER --> and the end of footer-modal div inside the modal-cart-main block
    const fallbackRegex = /<!-- FOOTER -->\s*<div class="footer-modal[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g;

    let newContent = content.replace(/(<!-- FOOTER -->\s*<div class="footer-modal[\s\S]*?Or continue shopping\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>)/, replacementHTML + "\n\n        </div>\n    </div>");
    
    // An even safer replacement just replacing the .footer-modal block inside .modal-cart-main:
    const safeRegex = /<!-- FOOTER -->\s*<div class="footer-modal p-6 border-t bg-white border-line w-full text-center">[\s\S]*?Or continue shopping\s*<\/div>\s*<\/div>/;

    newContent = content.replace(safeRegex, replacementHTML);

    if (content !== newContent) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log('Fixed Cart Footer in ' + file);
    }
}
