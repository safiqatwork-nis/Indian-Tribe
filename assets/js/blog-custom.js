/**
 * Blog Custom JS
 * Handles Blog Grid, Sidebar (Categories, Recent Posts), and Blog Detail
 */

document.addEventListener('DOMContentLoaded', () => {
    // Determine which page we are on
    const blogGrid = document.getElementById('blogGrid');
    const blogDetailContent = document.getElementById('blog-detail-content');

    // Shared API URL construction
    const getApiUrl = (endpoint) => {
        const base = (typeof API_BASE !== 'undefined' ? API_BASE : 'https://indiantribe.brandmindz.com/routes/auth/shop');
        // Ensure endpoint starts with / if not present
        const sep = endpoint.startsWith('/') ? '' : '/';
        return base + sep + endpoint;
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
    };

    // --- 1. Blog Grid (blog-default.html) ---
    if (blogGrid) {
        initBlogGrid();
    }

    // --- 2. Blog Sidebar (Shared) ---
    // Check if sidebar elements exist before running
    if (document.querySelector('.filter-category') || document.querySelector('.recent')) {
        initSidebar();
    }

    // --- 3. Blog Detail (blog-detail.html) ---
    if (blogDetailContent) {
        initBlogDetail();
    }

    // --- Functions ---

    function initBlogGrid() {
        const loading = document.getElementById('blogLoading');
        const API_URL = getApiUrl('get_blogs.php');

        fetch(API_URL)
            .then(res => res.json())
            .then(data => {
                if (loading) loading.style.display = 'none';
                if (data.success && data.blogs.length > 0) {
                    blogGrid.innerHTML = data.blogs.map(blog => {
                        let imagePath = blog.image || "assets/images/blog/placeholder.png";
                        if (imagePath !== "assets/images/blog/placeholder.png") {
                            if (!imagePath.startsWith("http")) {
                                imagePath = `https://indiantribe.brandmindz.com/uploads/blogs/${imagePath}`;
                            } else {
                                imagePath = imagePath.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
                            }
                        }

                        // Strip HTML from content for excerpt
                        const excerpt = blog.content ? blog.content.replace(/<[^>]*>/g, '').substring(0, 100) : '';

                        return `
                        <div class="blog-item bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md duration-300 flex flex-col h-full border border-line">
                            <a href="blog-detail.html?slug=${blog.slug}" class="block overflow-hidden aspect-[4/3]">
                                <img src="${imagePath}" alt="${blog.title}" 
                                     class="w-full h-full object-cover duration-300 hover:scale-105"
                                     onerror="this.src='./assets/images/blog/blog-placeholder.png'" />
                            </a>
                            <div class="p-5 flex flex-col flex-grow">
                                <div class="flex items-center gap-2 mb-3">
                                    <div class="blog-tag bg-green py-1 px-3 rounded-full text-xs font-semibold uppercase tracking-wider text-white">Blog</div>
                                    <span class="text-xs text-secondary">${formatDate(blog.created_at)}</span>
                                </div>
                                <a href="blog-detail.html?slug=${blog.slug}" class="heading6 hover:text-primary duration-300 mb-2 block line-clamp-2">${blog.title}</a>
                                <div class="text-secondary text-sm line-clamp-3 mb-4 flex-grow">${excerpt}...</div>
                                <a href="blog-detail.html?slug=${blog.slug}" class="text-button text-black hover:text-primary border-b border-black hover:border-primary pb-0.5 w-fit">Read More</a>
                            </div>
                        </div>
                        `;
                    }).join('');
                } else {
                    blogGrid.innerHTML = '<div class="col-span-full text-center py-10">No blogs found.</div>';
                }
            })
            .catch(err => {
                console.error('Error fetching blogs:', err);
                if (loading) loading.innerHTML = '<div class="text-red-500">Failed to load blogs.</div>';
            });
    }

    function initSidebar() {
        // Recent Posts
        const recentList = document.querySelector('.list-recent');
        if (recentList) {
            fetch(getApiUrl('get_blogs.php'))
                .then(res => res.json())
                .then(data => {
                    if (data.success && data.blogs.length > 0) {
                        // Take top 3
                        const recentBlogs = data.blogs.slice(0, 3);
                        recentList.innerHTML = recentBlogs.map(blog => {
                            let imagePath = blog.image || "assets/images/blog/placeholder.png";
                            if (imagePath !== "assets/images/blog/placeholder.png") {
                                if (!imagePath.startsWith("http")) {
                                    imagePath = `https://indiantribe.brandmindz.com/uploads/blogs/${imagePath}`;
                                } else {
                                    imagePath = imagePath.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
                                }
                            }

                            return `
                            <a href="blog-detail.html?slug=${blog.slug}" class="blog-item flex gap-4 mt-5 cursor-pointer">
                                <img src="${imagePath}" alt="${blog.title}" class="w-20 h-20 object-cover rounded-lg flex-shrink-0" 
                                     onerror="this.src='./assets/images/blog/blog-placeholder.png'" />
                                <div>
                                    <div class="blog-tag whitespace-nowrap bg-green py-0.5 px-2 rounded-full text-button-uppercase text-xs inline-block">Blog</div>
                                    <div class="text-title mt-1 line-clamp-2">${blog.title}</div>
                                </div>
                            </a>
                            `;
                        }).join('');
                    } else {
                        recentList.innerHTML = '<div class="mt-4 text-sm text-secondary">No recent posts.</div>';
                    }
                })
                .catch(err => console.error('Error fetching recent posts:', err));
        }

        // Categories
        const categoryList = document.querySelector('.list-cate');
        if (categoryList) {
            fetch(getApiUrl('get_categories.php'))
                .then(res => res.json())
                .then(data => {
                    if (data.success && data.categories.length > 0) {
                        categoryList.innerHTML = data.categories.map(cat => `
                            <div class="cate-item flex items-center justify-between cursor-pointer mt-3">
                                <a href="shop.html?category=${cat.id}" class="capitalize has-line-before hover:text-black text-secondary w-full">${cat.name}</a>
                            </div>
                        `).join('');
                    } else {
                        categoryList.innerHTML = '<div class="mt-3 text-sm text-secondary">No categories found.</div>';
                    }
                })
                .catch(err => console.error('Error fetching categories:', err));
        }

        // Hide Tags for now as per plan
        const tagSection = document.querySelector('.filter-tags');
        if (tagSection) {
            tagSection.style.display = 'none';
        }
    }

    function initBlogDetail() {
        const params = new URLSearchParams(window.location.search);
        const blogId = params.get('id') || params.get('slug');

        if (!blogId) {
            blogDetailContent.innerHTML = '<div class="text-center py-20 text-red-500">Blog not found.</div>';
            return;
        }

        // Try both API endpoint formats
        const apiUrl = getApiUrl('/get_blogs.php');
        
        fetch(apiUrl)
            .then(res => res.json())
            .then(data => {
                if (!data.success || !data.blogs || data.blogs.length === 0) {
                    blogDetailContent.innerHTML = '<div class="text-center py-20 text-red-500">Blog not found.</div>';
                    return;
                }

                // Find the blog by id or slug
                const blog = data.blogs.find(b => 
                    String(b.id) === String(blogId) || 
                    b.slug === blogId
                );

                if (!blog) {
                    blogDetailContent.innerHTML = '<div class="text-center py-20 text-red-500">Blog not found.</div>';
                    return;
                }

                let imagePath = blog.image || '';
                if (imagePath && !imagePath.startsWith('http') && !imagePath.startsWith('/')) {
                    imagePath = `https://indiantribe.brandmindz.com/uploads/blogs/${imagePath}`;
                }

                // Update Main Image
                const heroImg = document.querySelector('.blog-detail .bg-img img');
                if (heroImg) {
                    heroImg.src = imagePath;
                    heroImg.onerror = function () { this.src = './assets/images/blog/blog-placeholder.png'; };
                }

                // Render Content
                blogDetailContent.innerHTML = `
                    <div class="blog-info flex items-center gap-3 mb-4">
                         <div class="blog-tag bg-green py-1 px-3 rounded-full text-xs font-semibold uppercase tracking-wider text-white">Blog</div>
                         <span class="text-secondary">${formatDate(blog.created_at)}</span>
                    </div>
                    <h2 class="heading2 mb-6">${blog.title}</h2>
                    <div class="blog-content-body text-secondary text-lg leading-relaxed">
                        ${blog.content || ''}
                    </div>
                `;

                // Update Page Title
                document.title = `${blog.title} - Indian Tribe`;

            })
            .catch(err => {
                console.error('Error fetching blog details:', err);
                blogDetailContent.innerHTML = '<div class="text-center py-20 text-red-500">Failed to load blog details.</div>';
            });
    }
});
