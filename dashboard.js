let allUsers = JSON.parse(localStorage.getItem("facebookUser")) || [];
let currentUser = JSON.parse(localStorage.getItem("currentUser"));
let selectedImage = null;
let currentPosts = [];
let postsPerPage = 10;
let currentPage = 0;
let isLoading = false;
let currentSort = 'latest';
let isSearching = false;

class Post {
    constructor(id, text, ownerId, ownerName, imageUrl = null) {
        this.id = id;
        this.text = text;
        this.ownerId = ownerId;
        this.ownerName = ownerName;
        this.imageUrl = imageUrl;
        this.date = new Date();
        this.reactions = {};
        this.comments = [];
    }
}

function checkUser() {
    if (!currentUser) {
        window.location.href = "index.html";
        return;
    }
    updateNavProfile();
    loadInitialData();
}

function updateNavProfile() {
    const navProfilePic = document.getElementById('navProfilePic');
    const navUserName = document.getElementById('navUserName');
    const createPostProfilePic = document.getElementById('createPostProfilePic');

    if (navProfilePic) navProfilePic.src = currentUser.profilePicture || 'profile.jpg';
    if (navUserName) navUserName.textContent = currentUser.fullName || 'User';
    if (createPostProfilePic) createPostProfilePic.src = currentUser.profilePicture || 'profile.jpg';
}

function loadInitialData() {
    showPosts();
    setupInfiniteScroll();
    loadTheme();
    updateSortUI();
    setupSearch();
    setupEventListeners();
    setupMobileFeatures();
}

// Mobile functionality
function setupMobileFeatures() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mobileSidebar = document.getElementById('mobileSidebar');
    const closeMobileSidebar = document.getElementById('closeMobileSidebar');
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', toggleMobileSidebar);
    }
    
    if (closeMobileSidebar) {
        closeMobileSidebar.addEventListener('click', closeMobileSidebarFunc);
    }
    
    // Close mobile sidebar when clicking outside
    document.addEventListener('click', function(e) {
        if (mobileSidebar && !mobileSidebar.classList.contains('hidden') && 
            !e.target.closest('.mobile-sidebar') && 
            !e.target.closest('.mobile-menu-toggle') &&
            e.target !== mobileMenuToggle) {
            closeMobileSidebarFunc();
        }
    });
    
    // Handle touch events for better mobile interaction
    document.addEventListener('touchstart', function() {}, { passive: true });
    
    // Improve reaction picker for mobile
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 768) {
            const reactionBtn = e.target.closest('.reactionBtn');
            if (reactionBtn) {
                const picker = reactionBtn.parentElement.querySelector('.reactions-picker');
                if (picker) {
                 
                    document.querySelectorAll('.reactions-picker').forEach(p => {
                        if (p !== picker) p.style.display = 'none';
                    });
                    
                    picker.style.display = picker.style.display === 'block' ? 'none' : 'block';
                }
            } else if (!e.target.closest('.reactions-picker')) {
                // Close all pickers when clicking outside
                document.querySelectorAll('.reactions-picker').forEach(picker => {
                    picker.style.display = 'none';
                });
            }
        }
    });
    
    // Handle orientation changes
    window.addEventListener('orientationchange', function() {
        setTimeout(() => {
            // Refresh layout on orientation change
            if (window.innerWidth <= 768) {
                closeMobileSidebarFunc();
            }
        }, 300);
    });
}

function toggleMobileSidebar() {
    const mobileSidebar = document.getElementById('mobileSidebar');
    if (mobileSidebar) {
        mobileSidebar.classList.toggle('hidden');
        // Add backdrop when sidebar is open
        if (!mobileSidebar.classList.contains('hidden')) {
            createBackdrop();
        } else {
            removeBackdrop();
        }
    }
}

function closeMobileSidebarFunc() {
    const mobileSidebar = document.getElementById('mobileSidebar');
    if (mobileSidebar) {
        mobileSidebar.classList.add('hidden');
        removeBackdrop();
    }
}

function createBackdrop() {
    let backdrop = document.getElementById('mobileSidebarBackdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'mobileSidebarBackdrop';
        backdrop.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 999;
        `;
        backdrop.addEventListener('click', closeMobileSidebarFunc);
        document.body.appendChild(backdrop);
    }
}

function removeBackdrop() {
    const backdrop = document.getElementById('mobileSidebarBackdrop');
    if (backdrop) {
        backdrop.remove();
    }
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function (e) {
            const searchTerm = e.target.value.trim();
            if (searchTerm === '') {
                isSearching = false;
                showPosts();
                document.getElementById('searchResults').classList.add('hidden');
            } else {
                performSearch(searchTerm);
            }
        });

        searchInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                const searchTerm = e.target.value.trim();
                if (searchTerm) performSearch(searchTerm);
            }
        });
    }

    document.addEventListener('click', function (e) {
        const searchResults = document.getElementById('searchResults');
        const searchInput = document.getElementById('searchInput');
        if (!e.target.closest('#searchResults') && !e.target.closest('.search-container') && e.target !== searchInput) {
            searchResults.classList.add('hidden');
        }
    });
}

function performSearch(searchTerm) {
    const searchResults = document.getElementById('searchResults');
    const searchResultsContent = document.getElementById('searchResultsContent');

    if (!searchTerm) {
        searchResults.classList.add('hidden');
        isSearching = false;
        showPosts();
        return;
    }

    isSearching = true;
    const postResults = [];

    allUsers.forEach(user => {
        if (user.posts && Array.isArray(user.posts)) {
            user.posts.forEach(post => {
                if (post.text && post.text.toLowerCase().includes(searchTerm.toLowerCase())) {
                    postResults.push({ ...post, user: user });
                }
            });
        }
    });

    if (postResults.length === 0) {
        searchResultsContent.innerHTML = `
            <div class="text-center py-10">
                <i class="fas fa-search" style="font-size: 3rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                <h4 style="margin-bottom: 0.5rem;">No posts found</h4>
                <p>Try searching with different keywords</p>
            </div>`;
    } else {
        searchResultsContent.innerHTML = `
            <div style="margin-bottom: 1rem;">
                <h4 style="font-weight: 600;">Found ${postResults.length} posts</h4>
            </div>
            ${postResults.map(post => `
                <div class="search-result-item" onclick="focusOnPost(${post.id})">
                    <div class="search-result-user">
                        <img src="${post.user.profilePicture || 'profile.jpg'}" alt="${post.user.fullName}">
                        <div class="search-result-user-info">
                            <p class="search-result-user-name">${post.user.fullName}</p>
                            <p class="search-result-time">${formatTime(post.date)}</p>
                        </div>
                    </div>
                    <p class="search-result-text">${highlightSearchTerm(post.text, searchTerm)}</p>
                    <div class="search-result-stats">
                        ${getReactionsCount(post.reactions) > 0 ? `
                            <span class="search-result-stat">
                                <i class="fas fa-thumbs-up" style="color: var(--primary-color);"></i>
                                <span>${getReactionsCount(post.reactions)}</span>
                            </span>` : ''}
                        ${post.comments && post.comments.length > 0 ? `
                            <span class="search-result-stat">
                                <i class="fas fa-comment" style="color: var(--primary-color);"></i>
                                <span>${post.comments.length}</span>
                            </span>` : ''}
                    </div>
                </div>`).join('')}`;
    }

    searchResults.classList.remove('hidden');
    showToast(`Found ${postResults.length} posts for "${searchTerm}"`, "success");
}

function highlightSearchTerm(text, term) {
    if (!term) return text;
    const regex = new RegExp(`(${term})`, 'gi');
    return text.replace(regex, '<mark style="background-color: #ffeb3b; padding: 2px 4px; border-radius: 3px;">$1</mark>');
}

function focusOnPost(postId) {
    document.getElementById('searchInput').value = '';
    document.getElementById('searchResults').classList.add('hidden');
    isSearching = false;
    showPosts();

    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    if (postElement) {
        postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        postElement.style.boxShadow = '0 0 0 2px var(--primary-color)';
        postElement.style.borderRadius = 'var(--radius)';
        setTimeout(() => {
            postElement.style.boxShadow = '';
            postElement.style.borderRadius = '';
        }, 3000);
    }
    showToast("Navigated to post", "info");
}

function showPosts() {
    const postSection = document.getElementById("post-section");
    if (!postSection) return;

    let allPosts = [];
    if (isSearching && currentPosts.length > 0) {
        allPosts = [...currentPosts];
    } else {
        allUsers.forEach(user => {
            if (user.posts && Array.isArray(user.posts)) {
                user.posts.forEach(post => allPosts.push({ ...post, user: user }));
            }
        });
    }

    allPosts = sortPosts(allPosts, currentSort);
    currentPosts = allPosts;
    currentPage = 0;
    displayPostsPage();
}

function sortPosts(posts, sortType) {
    switch (sortType) {
        case 'latest': return posts.sort((a, b) => new Date(b.date) - new Date(a.date));
        case 'oldest': return posts.sort((a, b) => new Date(a.date) - new Date(b.date));
        case 'most_liked': return posts.sort((a, b) => getReactionsCount(b.reactions) - getReactionsCount(a.reactions));
        default: return posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    }
}

function changeSort(sortType) {
    currentSort = sortType;
    updateSortUI();
    showPosts();
    showToast(`Sorted by ${getSortName(sortType)}`, "info");
    // Also update mobile sort UI
    updateMobileSortUI();
}

function updateSortUI() {
    document.querySelectorAll('.sort-check').forEach(check => check.classList.add('hidden'));
    const currentCheck = document.getElementById(`check-${currentSort}`);
    if (currentCheck) currentCheck.classList.remove('hidden');
}

function updateMobileSortUI() {
    document.querySelectorAll('#mobileSidebar .sort-check').forEach(check => check.classList.add('hidden'));
    const currentMobileCheck = document.getElementById(`mobile-check-${currentSort}`);
    if (currentMobileCheck) currentMobileCheck.classList.remove('hidden');
}

function getSortName(sortType) {
    const names = { 'latest': 'Latest First', 'oldest': 'Oldest First', 'most_liked': 'Most Liked' };
    return names[sortType] || 'Latest';
}

function displayPostsPage() {
    const postSection = document.getElementById("post-section");
    const startIndex = currentPage * postsPerPage;
    const endIndex = startIndex + postsPerPage;
    const postsToShow = currentPosts.slice(startIndex, endIndex);

    if (currentPage === 0) postSection.innerHTML = '';

    if (currentPosts.length === 0) {
        postSection.innerHTML = `
            <div class="card text-center">
                <i class="fas fa-newspaper" style="font-size: 3rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                <h3 style="margin-bottom: 0.5rem;">No posts yet</h3>
                <p style="margin-bottom: 1rem;">Be the first to create a post!</p>
                <button onclick="document.getElementById('post-content').focus()" class="btn-primary">
                    Create First Post
                </button>
            </div>`;
        return;
    }

    postsToShow.forEach(postData => {
        const post = postData;
        const postUser = postData.user || allUsers.find(u => u.id === post.ownerId) || currentUser;
        const userReaction = getUserReaction(post.reactions, currentUser.id);
        const reactionsCount = getReactionsCount(post.reactions);
        const topReactions = getTopReactions(post.reactions);

        const postCard = document.createElement("div");
        postCard.className = "card single-post";
        postCard.setAttribute('data-post-id', post.id);
        postCard.innerHTML = `
            <div class="post-header">
                <img src="${postUser.profilePicture || 'profile.jpg'}" alt="User">
                <div class="post-user-info">
                    <p class="post-user-name">${post.ownerName}</p>
                    <p class="post-time">${formatTime(post.date)}</p>
                </div>
                ${post.ownerId === currentUser.id ? `
                    <div class="post-actions-container">
                        <button onclick="editPost(${post.id})" title="Edit Post" class="post-action">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deletePost(${post.id})" title="Delete Post" class="post-action">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>` : ''}
            </div>
            <div class="post-content">${post.text || ''}</div>
            ${post.imageUrl ? `
                <div class="post-image-container">
                    <img src="${post.imageUrl}" alt="Post image" class="post-image">
                </div>` : ''}
            ${reactionsCount > 0 ? `
                <div class="post-stats">
                    <div class="reactions-count">
                        ${topReactions.map(reaction => `<span>${getReactionEmoji(reaction.type)}</span>`).join('')}
                        <span>${reactionsCount}</span>
                    </div>
                </div>` : ''}
            <div class="post-engagement">
                <div class="reaction-container">
                    <button class="reactionBtn ${userReaction ? 'active' : ''}" data-post-id="${post.id}">
                        <span class="reaction-emoji">${userReaction ? getReactionEmoji(userReaction) : '👍'}</span>
                        <span class="reaction-text">${userReaction ? getReactionName(userReaction) : 'Like'}</span>
                    </button>
                    <div class="reactions-picker">
                        <button class="reaction-option" data-reaction="like" title="Like"><span>👍</span></button>
                        <button class="reaction-option" data-reaction="love" title="Love"><span>❤️</span></button>
                        <button class="reaction-option" data-reaction="haha" title="Haha"><span>😂</span></button>
                        <button class="reaction-option" data-reaction="wow" title="Wow"><span>😮</span></button>
                        <button class="reaction-option" data-reaction="sad" title="Sad"><span>😢</span></button>
                        <button class="reaction-option" data-reaction="angry" title="Angry"><span>😠</span></button>
                    </div>
                </div>
                <button class="commentToggle post-action-btn">
                    <i class="far fa-comment"></i> <span>Comment</span>
                </button>
                <button class="saveBtn post-action-btn ${isPostSaved(post.id) ? 'active' : ''}" data-post-id="${post.id}">
                    <i class="${isPostSaved(post.id) ? 'fas' : 'far'} fa-bookmark"></i> 
                    <span>${isPostSaved(post.id) ? 'Saved' : 'Save'}</span>
                </button>
            </div>
            <div class="comment-section hidden">
                <div class="comment-box">
                    <input type="text" class="commentInput" placeholder="Write a comment...">
                    <button class="commentPost">Post</button>
                </div>
                <div class="comment-list">
                    ${post.comments && post.comments.length > 0 ? post.comments.map((comment, index) => `
                        <div class="comment">
                            <div class="comment-content">
                                <div class="comment-user">${comment.userName}:</div>
                                <div class="comment-text">${comment.text}</div>
                            </div>
                            ${comment.userId === currentUser.id ? `
                                <button onclick="deleteComment(${post.id}, ${index})" class="delete-comment">
                                    <i class="fas fa-trash"></i>
                                </button>` : ''}
                        </div>`).join('') : '<p class="text-center">No comments yet</p>'}
                </div>
            </div>`;

        setupPostEventListeners(postCard, post);
        postSection.appendChild(postCard);
    });

    updateLoadMoreButton();
}

function setupPostEventListeners(postCard, post) {
    const reactionBtn = postCard.querySelector('.reactionBtn');
    const reactionsPicker = postCard.querySelector('.reactions-picker');
    const reactionOptions = postCard.querySelectorAll('.reaction-option');

    // Desktop hover behavior
    if (window.innerWidth > 768) {
        reactionBtn.addEventListener('mouseenter', () => reactionsPicker.style.display = 'block');
        postCard.querySelector('.reaction-container').addEventListener('mouseleave', () => {
            setTimeout(() => {
                if (!postCard.querySelector('.reaction-container:hover')) reactionsPicker.style.display = 'none';
            }, 300);
        });
    }

    reactionOptions.forEach(option => {
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            const reactionType = option.getAttribute('data-reaction');
            addReaction(post.id, reactionType);
            reactionsPicker.style.display = 'none';
        });
    });

    reactionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!getUserReaction(post.reactions, currentUser.id)) addReaction(post.id, 'like');
        else removeReaction(post.id);
    });

    const commentToggle = postCard.querySelector('.commentToggle');
    const commentSection = postCard.querySelector('.comment-section');
    commentToggle.onclick = () => commentSection.classList.toggle('hidden');

    const commentPostBtn = postCard.querySelector('.commentPost');
    const commentInput = postCard.querySelector('.commentInput');
    commentPostBtn.onclick = () => {
        const commentText = commentInput.value.trim();
        if (commentText) {
            addComment(post.id, commentText);
            commentInput.value = '';
        }
    };

    commentInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const commentText = commentInput.value.trim();
            if (commentText) {
                addComment(post.id, commentText);
                commentInput.value = '';
            }
        }
    });

    const saveBtn = postCard.querySelector('.saveBtn');
    saveBtn.onclick = () => toggleSavePost(post.id);
}

function addReaction(postId, reactionType) {
    let postUpdated = false;
    allUsers.forEach(user => {
        if (user.posts) {
            user.posts.forEach(post => {
                if (post.id === postId) {
                    if (!post.reactions) post.reactions = {};
                    Object.keys(post.reactions).forEach(type => {
                        const index = post.reactions[type].indexOf(currentUser.id);
                        if (index !== -1) {
                            post.reactions[type].splice(index, 1);
                            if (post.reactions[type].length === 0) delete post.reactions[type];
                        }
                    });
                    if (!post.reactions[reactionType]) post.reactions[reactionType] = [];
                    post.reactions[reactionType].push(currentUser.id);
                    postUpdated = true;
                    showToast(`Reacted with ${getReactionName(reactionType)}!`, "success");
                }
            });
        }
    });
    if (postUpdated) {
        saveData();
        updateReactionUI(postId, reactionType);
    }
}

function removeReaction(postId) {
    let postUpdated = false;
    allUsers.forEach(user => {
        if (user.posts) {
            user.posts.forEach(post => {
                if (post.id === postId && post.reactions) {
                    Object.keys(post.reactions).forEach(type => {
                        const index = post.reactions[type].indexOf(currentUser.id);
                        if (index !== -1) {
                            post.reactions[type].splice(index, 1);
                            if (post.reactions[type].length === 0) delete post.reactions[type];
                            postUpdated = true;
                            showToast("Reaction removed!", "info");
                        }
                    });
                }
            });
        }
    });
    if (postUpdated) {
        saveData();
        updateReactionUI(postId, null);
    }
}

function updateReactionUI(postId, reactionType) {
    const postElement = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postElement) return;
    const reactionBtn = postElement.querySelector('.reactionBtn');
    const reactionEmoji = reactionBtn.querySelector('.reaction-emoji');
    const reactionText = reactionBtn.querySelector('.reaction-text');

    if (reactionType) {
        reactionEmoji.textContent = getReactionEmoji(reactionType);
        reactionText.textContent = getReactionName(reactionType);
        reactionBtn.classList.add('active');
    } else {
        reactionEmoji.textContent = '👍';
        reactionText.textContent = 'Like';
        reactionBtn.classList.remove('active');
    }

    const post = findPostById(postId);
    if (post) {
        const reactionsCount = getReactionsCount(post.reactions);
        const topReactions = getTopReactions(post.reactions);
        let reactionsBar = postElement.querySelector('.post-stats');
        if (reactionsCount > 0) {
            if (!reactionsBar) {
                reactionsBar = document.createElement('div');
                reactionsBar.className = 'post-stats';
                postElement.querySelector('.post-content').after(reactionsBar);
            }
            reactionsBar.innerHTML = `<div class="reactions-count">
                ${topReactions.map(reaction => `<span>${getReactionEmoji(reaction.type)}</span>`).join('')}
                <span>${reactionsCount}</span></div>`;
        } else if (reactionsBar) reactionsBar.remove();
    }
}

function getUserReaction(reactions, userId) {
    if (!reactions) return null;
    for (const type in reactions) {
        if (reactions[type].includes(userId)) return type;
    }
    return null;
}

function getReactionsCount(reactions) {
    if (!reactions) return 0;
    let count = 0;
    for (const type in reactions) count += reactions[type].length;
    return count;
}

function getTopReactions(reactions, limit = 3) {
    if (!reactions) return [];
    const reactionTypes = Object.keys(reactions);
    return reactionTypes
        .map(type => ({ type, count: reactions[type].length }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
}

function getReactionEmoji(type) {
    const emojis = { 'like': '👍', 'love': '❤️', 'haha': '😂', 'wow': '😮', 'sad': '😢', 'angry': '😠' };
    return emojis[type] || '👍';
}

function getReactionName(type) {
    const names = { 'like': 'Like', 'love': 'Love', 'haha': 'Haha', 'wow': 'Wow', 'sad': 'Sad', 'angry': 'Angry' };
    return names[type] || 'Like';
}

function findPostById(postId) {
    for (const user of allUsers) {
        if (user.posts) {
            const post = user.posts.find(p => p.id === postId);
            if (post) return post;
        }
    }
    return null;
}

function updateLoadMoreButton() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) {
        const hasMorePosts = (currentPage + 1) * postsPerPage < currentPosts.length;
        loadMoreBtn.classList.toggle('hidden', !hasMorePosts);
    }
}

function loadMorePosts() {
    if (isLoading) return;
    isLoading = true;
    currentPage++;
    setTimeout(() => {
        displayPostsPage();
        isLoading = false;
    }, 500);
}

function toggleImageUpload() {
    const uploadSection = document.querySelector('.image-upload-section');
    uploadSection.classList.toggle('hidden');
}

function removeImage() {
    selectedImage = null;
    document.getElementById('postImage').value = '';
    document.getElementById('imagePreview').innerHTML = '';
}

function openEmojiPicker() {
    const postContent = document.getElementById('post-content');
    const rect = postContent.getBoundingClientRect();
    const emojiPicker = document.createElement('div');
    emojiPicker.className = 'emoji-picker';
    emojiPicker.style.top = (rect.bottom + 5) + 'px';
    emojiPicker.style.left = rect.left + 'px';

    const emojis = ['😀', '😂', '❤️', '😍', '🤔', '👏', '🎉', '🔥', '👍', '🙏', '😊', '🥰', '😎', '🤩', '😜', '🙈', '💯', '✨'];
    emojiPicker.innerHTML = emojis.map(emoji => `<button onclick="addEmoji('${emoji}')">${emoji}</button>`).join('');
    document.body.appendChild(emojiPicker);

    setTimeout(() => {
        const closePicker = (e) => {
            if (!emojiPicker.contains(e.target) && e.target !== document.getElementById('post-content')) {
                emojiPicker.remove();
                document.removeEventListener('click', closePicker);
            }
        };
        document.addEventListener('click', closePicker);
    }, 100);
}

function addEmoji(emoji) {
    const postContent = document.getElementById('post-content');
    const start = postContent.selectionStart;
    const end = postContent.selectionEnd;
    const text = postContent.value;
    postContent.value = text.substring(0, start) + emoji + text.substring(end);
    postContent.focus();
    postContent.selectionStart = postContent.selectionEnd = start + emoji.length;
    document.querySelector('.emoji-picker')?.remove();
}

function openImageUrlModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Add Image URL</h3>
                <span class="close-modal" onclick="this.closest('.modal').remove()">&times;</span>
            </div>
            <input type="url" id="imageUrlInput" placeholder="https://example.com/image.jpg" class="form-group" value="${selectedImage || ''}">
            <div class="modal-actions">
                <button onclick="addImageFromUrl()" class="btn-primary">Add Image</button>
                <button onclick="this.closest('.modal').remove()" class="btn-secondary">Cancel</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    setTimeout(() => document.getElementById('imageUrlInput').focus(), 100);
}

function addImageFromUrl() {
    const imageUrl = document.getElementById('imageUrlInput').value.trim();
    if (!imageUrl) {
        showToast("Please enter an image URL", "error");
        return;
    }
    if (!isValidUrl(imageUrl)) {
        showToast("Please enter a valid image URL", "error");
        return;
    }
    selectedImage = imageUrl;
    document.getElementById('imagePreview').innerHTML = `
        <div class="image-preview">
            <img src="${imageUrl}" alt="Preview" onerror="handleImageError()">
            <button class="btn-danger" onclick="removeImage()">Remove</button>
        </div>
        <p class="image-url-text">Image URL: ${imageUrl}</p>`;
    document.querySelector('.modal').remove();
    showToast("Image URL added successfully!", "success");
}

function isValidUrl(string) {
    try { new URL(string); return true; } catch (_) { return false; }
}

function handleImageError() {
    showToast("Failed to load image from URL. Please check the URL and try again.", "error");
    removeImage();
}

function handlePost() {
    const postContent = document.getElementById("post-content");
    const text = postContent.value.trim();
    if (!text && !selectedImage) {
        showToast("Please write something or add an image before posting!", "error");
        return;
    }

    const post = new Post(Date.now() + Math.random(), text, currentUser.id, currentUser.fullName, selectedImage);
    if (!currentUser.posts) currentUser.posts = [];
    currentUser.posts.unshift(post);

    const userIndex = allUsers.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) allUsers[userIndex] = currentUser;
    else allUsers.push(currentUser);

    saveData();
    postContent.value = "";
    selectedImage = null;
    document.getElementById('imagePreview').innerHTML = '';
    document.querySelector('.image-upload-section').classList.add('hidden');
    showPosts();
    showToast("Post published successfully!", "success");
}

function toggleSavePost(postId) {
    if (!currentUser.savedPosts) currentUser.savedPosts = [];
    const saveIndex = currentUser.savedPosts.indexOf(postId);
    if (saveIndex === -1) {
        currentUser.savedPosts.push(postId);
        showToast("Post saved!", "success");
    } else {
        currentUser.savedPosts.splice(saveIndex, 1);
        showToast("Post unsaved!", "info");
    }
    saveData();
    showPosts();
}

function isPostSaved(postId) {
    return currentUser.savedPosts && currentUser.savedPosts.includes(postId);
}

function editPost(postId) {
    let postToEdit = null;
    if (currentUser.posts) postToEdit = currentUser.posts.find(p => p.id === postId);
    if (!postToEdit) {
        showToast("Post not found!", "error");
        return;
    }
    const newText = prompt("Edit your post:", postToEdit.text);
    if (newText !== null && newText.trim() !== "") {
        postToEdit.text = newText.trim();
        saveData();
        showPosts();
        showToast("Post updated successfully!", "success");
    }
}

function deletePost(postId) {
    if (!confirm("Are you sure you want to delete this post?")) return;
    if (currentUser.posts) currentUser.posts = currentUser.posts.filter(p => p.id !== postId);
    allUsers = allUsers.map(user => user.id === currentUser.id ? currentUser : user);
    saveData();
    showPosts();
    showToast("Post deleted successfully!", "success");
}

function addComment(postId, text) {
    let commentAdded = false;
    allUsers.forEach(user => {
        if (user.posts) {
            user.posts.forEach(post => {
                if (post.id === postId) {
                    if (!post.comments) post.comments = [];
                    post.comments.push({
                        userId: currentUser.id,
                        userName: currentUser.fullName,
                        text: text,
                        date: new Date()
                    });
                    commentAdded = true;
                }
            });
        }
    });
    if (commentAdded) {
        saveData();
        showPosts();
        showToast("Comment added!", "success");
    }
}

function deleteComment(postId, commentIndex) {
    allUsers.forEach(user => {
        if (user.posts) {
            user.posts.forEach(post => {
                if (post.id === postId && post.comments && post.comments[commentIndex]) {
                    post.comments.splice(commentIndex, 1);
                }
            });
        }
    });
    saveData();
    showPosts();
    showToast("Comment deleted!", "success");
}

function openProfilePopup() {
    const profilePopup = document.getElementById("userProfilePopup");
    const popupName = document.getElementById("popupName");
    const popupEmail = document.getElementById("popupEmail");
    const popupBio = document.getElementById("popupBio");
    const popupProfilePic = document.getElementById("popupProfilePic");

    popupName.textContent = currentUser.fullName || "User Name";
    popupEmail.textContent = currentUser.email || "user@email.com";
    popupBio.textContent = currentUser.bio || "No bio yet";
    popupProfilePic.src = currentUser.profilePicture || "profile.jpg";
    profilePopup.classList.remove("hidden");
}

function openEditProfile() {
    const popup = document.getElementById('editProfilePopup');
    const editFirstName = document.getElementById('editFirstName');
    const editSureName = document.getElementById('editSureName');
    const editEmail = document.getElementById('editEmail');
    const editBio = document.getElementById('editBio');
    const editProfilePic = document.getElementById('editProfilePic');

    const names = (currentUser.fullName || "").split(" ");
    editFirstName.value = names[0] || '';
    editSureName.value = names.slice(1).join(" ") || '';
    editEmail.value = currentUser.email || '';
    editBio.value = currentUser.bio || '';
    editProfilePic.src = currentUser.profilePicture || 'profile.jpg';
    popup.classList.remove('hidden');
    document.getElementById('userProfilePopup').classList.add('hidden');
}

function saveProfile() {
    const editFirstName = document.getElementById('editFirstName');
    const editSureName = document.getElementById('editSureName');
    const editEmail = document.getElementById('editEmail');
    const editBio = document.getElementById('editBio');
    const editProfilePic = document.getElementById('editProfilePic');

    if (editFirstName && editFirstName.value) currentUser.firstName = editFirstName.value;
    if (editSureName && editSureName.value) currentUser.sureName = editSureName.value;
    if (editEmail && editEmail.value) currentUser.email = editEmail.value;
    if (editBio) currentUser.bio = editBio.value;

    currentUser.fullName = (editFirstName.value + " " + editSureName.value).trim();
    currentUser.profilePicture = editProfilePic.src;
    saveData();
    updateNavProfile();
    document.getElementById('editProfilePopup').classList.add('hidden');
    showToast('Profile updated successfully!', 'success');
}

function logout() {
    if (confirm("Are you sure you want to log out?")) {
        localStorage.removeItem("currentUser");
        localStorage.removeItem("theme");
        window.location.href = "index.html";
    }
}

function formatTime(date) {
    const now = new Date();
    const postDate = new Date(date);
    const diff = now - postDate;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
    return postDate.toLocaleDateString();
}

function saveData() {
    localStorage.setItem("facebookUser", JSON.stringify(allUsers));
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
}

function showToast(message, type = 'info') {
    document.querySelectorAll('.toast').forEach(toast => toast.remove());
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500'}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => { if (toast.parentNode) document.body.removeChild(toast); }, 300);
    }, 3000);
}

function toggleTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    const html = document.documentElement;
    
    if (themeToggle.checked) {
        // Switch to dark mode
        html.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        if (mobileThemeToggle) mobileThemeToggle.checked = true;
        showToast("Dark mode enabled", "success");
    } else {
        // Switch to light mode
        html.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        if (mobileThemeToggle) mobileThemeToggle.checked = false;
        showToast("Light mode enabled", "success");
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    const themeToggle = document.getElementById('themeToggle');
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    const html = document.documentElement;
    
    if (savedTheme === 'dark') {
        html.setAttribute('data-theme', 'dark');
        if (themeToggle) themeToggle.checked = true;
        if (mobileThemeToggle) mobileThemeToggle.checked = true;
    } else {
        html.removeAttribute('data-theme');
        if (themeToggle) themeToggle.checked = false;
        if (mobileThemeToggle) mobileThemeToggle.checked = false;
    }
}

function setupInfiniteScroll() {
    window.addEventListener('scroll', () => {
        if (isLoading) return;
        const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
        if (scrollTop + clientHeight >= scrollHeight - 100) {
            if ((currentPage + 1) * postsPerPage < currentPosts.length) loadMorePosts();
        }
    });
}

function toggleNotifications() {
    const popup = document.getElementById('notificationsPopup');
    popup.classList.toggle('hidden');
}

function loadNotifications() {
    const notificationsList = document.getElementById('notificationsList');
    if (notificationsList) {
        notificationsList.innerHTML = `
            <div class="text-center">
                <i class="fas fa-bell" style="font-size: 3rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                <h4 style="margin-bottom: 0.5rem;">No notifications</h4>
                <p>Your notifications will appear here</p>
            </div>`;
    }
}

function setupEventListeners() {
    const postImageInput = document.getElementById('postImage');
    if (postImageInput) {
        postImageInput.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    selectedImage = e.target.result;
                    document.getElementById('imagePreview').innerHTML = `
                        <div class="image-preview">
                            <img src="${selectedImage}" alt="Preview">
                            <button class="btn-danger" onclick="removeImage()">Remove</button>
                        </div>`;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    const profilePictureInput = document.getElementById('profilePictureInput');
    if (profilePictureInput) {
        profilePictureInput.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    document.getElementById('editProfilePic').src = e.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Theme toggle event listeners
    const themeToggle = document.getElementById('themeToggle');
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    
    if (themeToggle) {
        themeToggle.addEventListener('change', toggleTheme);
    }
    
    if (mobileThemeToggle) {
        mobileThemeToggle.addEventListener('change', function() {
            // Sync both toggles
            if (themeToggle) themeToggle.checked = this.checked;
            toggleTheme();
        });
    }

    window.onclick = function (e) {
        const profilePopup = document.getElementById('userProfilePopup');
        const editPopup = document.getElementById('editProfilePopup');
        const notificationsPopup = document.getElementById('notificationsPopup');
        if (e.target === profilePopup) profilePopup.classList.add("hidden");
        if (e.target === editPopup) editPopup.classList.add('hidden');
        if (e.target === notificationsPopup) notificationsPopup.classList.add('hidden');
    };

    const closeProfile = document.getElementById('closeProfile');
    if (closeProfile) closeProfile.onclick = () => document.getElementById('userProfilePopup').classList.add("hidden");

    const closeEditProfile = document.getElementById('closeEditProfile');
    if (closeEditProfile) closeEditProfile.onclick = () => document.getElementById('editProfilePopup').classList.add('hidden');

    loadNotifications();
}


checkUser();