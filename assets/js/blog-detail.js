document.addEventListener('DOMContentLoaded', () => {
    const blogDetailContent = document.getElementById('blog-detail-content');
    const relatedBlogsList = document.getElementById('related-blogs-list');

    // Helper to get query params
    function getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
    }

    const currentSlug = getQueryParam('slug');

    if (!currentSlug) {
        // Handle case where no slug is provided, maybe redirect to blog-list or show error
        if (blogDetailContent) {
            blogDetailContent.innerHTML = '<p class="text-center text-red-500">No blog specified.</p>';
        }
        return;
    }

    fetch('https://indiantribe.brandmindz.com/routes/auth/shop/get_blogs.php')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.blogs) {
                const currentBlog = data.blogs.find(b => b.slug === currentSlug);
                
                if (currentBlog) {
                    renderBlogDetail(currentBlog);
                } else {
                    if (blogDetailContent) {
                        blogDetailContent.innerHTML = '<p class="text-center text-red-500">Blog not found.</p>';
                    }
                }

                renderRelatedBlogs(data.blogs, currentSlug);
            }
        })
        .catch(error => console.error('Error fetching blogs:', error));

    function renderBlogDetail(blog) {
        if (!blogDetailContent) return;

        let image = blog.image || "assets/images/blog/placeholder.png";
        if (image !== "assets/images/blog/placeholder.png") {
            if (!image.startsWith("http")) {
                image = `https://indiantribe.brandmindz.com/uploads/blogs/${image}`;
            } else {
                image = image.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
            }
        }
        
        // Format date
        const date = new Date(blog.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        blogDetailContent.innerHTML = `
            <div class="blog-tag bg-green py-1 px-2.5 rounded-full text-button-uppercase inline-block">Blog</div>
            <div class="heading3 blog-title mt-3">${blog.title}</div>
            <div class="author flex items-center gap-4 mt-4">
                <div class="avatar w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                    <img src="assets/images/blog/admin.png" alt="avatar" class="w-full h-full object-cover" />
                </div>
                <div class="flex items-center gap-2">
                    <div class="blog-author caption1 text-secondary">by Admin</div>
                    <div class="line w-5 h-px bg-secondary"></div>
                    <div class="blog-date caption1 text-secondary">${date}</div>
                </div>
            </div>
            <div class="content md:mt-8 mt-5">
                <div class="blog-description body1">${blog.content}</div> 
            </div>
            <div class="action flex items-center justify-between flex-wrap gap-5 md:mt-8 mt-5">
                 <div class="left flex items-center gap-3 flex-wrap">
                    <p>Tag:</p>
                    <div class="list flex items-center gap-3 flex-wrap">
                        <a href="blog-default.html" class="tags bg-surface py-1.5 px-4 rounded-full text-button-uppercase cursor-pointer duration-300 hover:bg-black hover:text-white"> fashion </a>
                        <a href="blog-default.html" class="tags bg-surface py-1.5 px-4 rounded-full text-button-uppercase cursor-pointer duration-300 hover:bg-black hover:text-white"> yoga </a>
                        <a href="blog-default.html" class="tags bg-surface py-1.5 px-4 rounded-full text-button-uppercase cursor-pointer duration-300 hover:bg-black hover:text-white"> organic </a>
                    </div>
                </div>
                <div class="right flex items-center gap-3 flex-wrap">
                    <p>Share:</p>
                    <div class="list flex items-center gap-3 flex-wrap">
                        <a href="https://www.facebook.com/" target="_blank" class="bg-surface w-10 h-10 flex items-center justify-center rounded-full duration-300 hover:bg-black hover:text-white">
                            <div class="icon-facebook duration-100"></div>
                        </a>
                        <a href="https://www.instagram.com/" target="_blank" class="bg-surface w-10 h-10 flex items-center justify-center rounded-full duration-300 hover:bg-black hover:text-white">
                            <div class="icon-instagram duration-100"></div>
                        </a>
                        <a href="https://www.twitter.com/" target="_blank" class="bg-surface w-10 h-10 flex items-center justify-center rounded-full duration-300 hover:bg-black hover:text-white">
                            <div class="icon-twitter duration-100"></div>
                        </a>
                         <a href="https://www.youtube.com/" target="_blank" class="bg-surface w-10 h-10 flex items-center justify-center rounded-full duration-300 hover:bg-black hover:text-white">
                            <div class="icon-youtube duration-100"></div>
                        </a>
                        <a href="https://www.pinterest.com/" target="_blank" class="bg-surface w-10 h-10 flex items-center justify-center rounded-full duration-300 hover:bg-black hover:text-white">
                            <div class="icon-pinterest duration-100"></div>
                        </a>
                    </div>
                </div>
            </div>
        `;
        
        // Update main image
        const mainImage = document.querySelector('.blog-detail .bg-img img');
        if (mainImage) {
            mainImage.src = image;
        }
    }

    function renderRelatedBlogs(blogs, currentSlug) {
        if (!relatedBlogsList) return;

        const otherBlogs = blogs.filter(b => b.slug !== currentSlug);
        relatedBlogsList.innerHTML = '';

        otherBlogs.forEach(blog => {
        let image = blog.image || "assets/images/blog/placeholder.png";
        if (image !== "assets/images/blog/placeholder.png") {
            if (!image.startsWith("http")) {
                image = `https://indiantribe.brandmindz.com/uploads/blogs/${image}`;
            } else {
                image = image.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
            }
        }

            const date = new Date(blog.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const blogItem = `
                <div class="blog-item style-one h-full cursor-pointer">
                    <a href="blog-detail.html?slug=${blog.slug}" class="blog-main h-full block">
                        <div class="blog-thumb rounded-[20px] overflow-hidden">
                            <img src="${image}" alt="blog-img" class="w-full duration-500" />
                        </div>
                        <div class="blog-infor mt-7">
                            <div class="blog-tag bg-green py-1 px-2.5 rounded-full text-button-uppercase inline-block">Blog</div>
                            <div class="heading6 blog-title mt-3 duration-300">${blog.title}</div>
                            <div class="flex items-center gap-2 mt-2">
                                <div class="blog-author caption1 text-secondary">by Admin</div>
                                <span class="w-[20px] h-[1px] bg-black"></span>
                                <div class="blog-date caption1 text-secondary">${date}</div>
                            </div>
                        </div>
                    </a>
                </div>
            `;
            relatedBlogsList.insertAdjacentHTML('beforeend', blogItem);
        });
    }
});
