const testimonials = [
    {
        name: "Meenakshi R.",
        text: "I always look for natural products for my family. These products felt safe from the first use, especially for my baby. I’m really happy with the quality."
    },
    {
        name: "Revathi S.",
        text: "After my baby was born, I was very careful about what I used. These products reminded me of the care my paati followed at home."
    },
    {
        name: "Karthik M.",
        text: "My skin is very sensitive, so I usually avoid trying new brands. But this one worked well and didn’t cause any irritation."
    },
    {
        name: "Lakshmi V.",
        text: "I like that the brand follows traditional wellness methods. It feels honest and close to our Tamil way of life."
    },
    {
        name: "Sangeetha P.",
        text: "My baby often gets rashes with new products. I was nervous at first, but these worked really well and suited her skin."
    },
    {
        name: "Prabhu K.",
        text: "What I liked most was the simple ingredients and mild smell. It feels natural and not like chemical products."
    },
    {
        name: "Anitha R.",
        text: "I don’t usually trust online brands easily. But after my first order, I felt confident and ordered again."
    },
    {
        name: "Deepa N.",
        text: "It honestly feels like homemade care. Even the elders at home were happy after seeing the products."
    },
    {
        name: "Ramesh T.",
        text: "The packaging was neat and delivery was on time. Most importantly, the products felt safe for children."
    },
    {
        name: "Kavitha S.",
        text: "These products give a traditional village-style purity with modern quality. I’m satisfied with every purchase so far."
    },
    {
        name: "Manoj K., Chennai",
        text: "Baby ku konjam weak ah irundhudhu. Doctor suggestion kooda follow pannom, but indha weight gain mix regular ah kudutha apram nalla improvement therinjiduchu."
    },
    {
        name: "Divya R., Coimbatore",
        text: "En baby ku 7 months aagum. Sprouted ragi mix start pannom. Digestion smooth ah irukku, constipation illa. Weight gain kooda konjam improve aayiduchu. Romba happy 😊"
    },
    {
        name: "Dinesh R., Madurai",
        text: "I add pure moringa powder to my soups and curries. It feels fresh and natural. The quality seems genuine."
    }
];

const testimonialImages = [
    "assets/images/home/client1.jpg",
    "assets/images/home/client2.jpg",
    "assets/images/home/client3.jpg"
];

// Run immediately if script is placed at end of body
(function () {
    const wrapper = document.getElementById("testimonial-wrapper");
    if (!wrapper) return;

    let html = "";
    testimonials.forEach((t, index) => {
        const image = testimonialImages[index % testimonialImages.length];
        html += `
            <div class="swiper-slide">
                <div class="testi-item flex flex-col items-center justify-center xl:px-[120px] md:px-[60px] px-8">
                    <div class="desc heading4 font-medium text-center">${t.text}</div>
                    <div class="infor flex flex-col items-center justify-center mt-10">
                        <div class="avatar w-20 h-20 rounded-full overflow-hidden">
                            <img src="${image}" alt="avatar" class="w-full h-full object-cover" />
                        </div>
                        <div class="name body1 font-semibold uppercase mt-5">${t.name}</div>
                    </div>
                </div>
            </div>
        `;
    });

    wrapper.innerHTML = html;

    // Initialize Swiper after content is loaded
    if (typeof Swiper !== 'undefined') {
        new Swiper(".swiper-testimonial-four", {
            navigation: {
                prevEl: ".swiper-button-prev",
                nextEl: ".swiper-button-next",
            },
            autoplay: {
                delay: 3000,
            },
            loop: false,
            slidesPerView: 1,
            spaceBetween: 0,
        });
    }
})();
