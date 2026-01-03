// Configuration
const API_BASE_URL = 'http://localhost:9000';
let authToken = localStorage.getItem('authToken') || null;
let adminUsername = localStorage.getItem('adminUsername') || null;

// ==========================================
// Page Navigation
// ==========================================

function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    document.getElementById(pageId).classList.add('active');

    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
}

document.getElementById('homeBtn').addEventListener('click', () => showPage('homePage'));
document.getElementById('toolsBtn').addEventListener('click', () => {
    showPage('toolsPage');
    loadTools();
});
document.getElementById('adminBtn').addEventListener('click', () => {
    showPage('adminPage');
    if (authToken) {
        showAdminDashboard();
    }
});

document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('toolsBtn').click();
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    logout();
});

// ==========================================
// Navigation State
// ==========================================

function updateNavigation() {
    if (authToken) {
        document.getElementById('logoutBtn').style.display = 'block';
    } else {
        document.getElementById('logoutBtn').style.display = 'none';
    }
}

// ==========================================
// Utilities
// ==========================================

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

async function apiCall(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        if (response.status === 401) {
            logout();
            throw new Error('Unauthorized');
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || `Error: ${response.status}`);
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ==========================================
// Tools Management
// ==========================================

async function loadTools(filters = {}) {
    try {
        const params = new URLSearchParams();
        if (filters.category) params.append('category', filters.category);
        if (filters.pricing) params.append('pricing', filters.pricing);
        if (filters.min_rating) params.append('min_rating', filters.min_rating);

        const tools = await apiCall(`/tools?${params.toString()}`);
        renderTools(tools);
        populateFilters(tools);
    } catch (error) {
        showToast('Failed to load tools', 'error');
    }
}

function populateFilters(tools) {
    // Get unique categories
    const categories = [...new Set(tools.map(t => t.category))];
    const categorySelect = document.getElementById('categoryFilter');
    
    categories.forEach(category => {
        if (!Array.from(categorySelect.options).some(opt => opt.value === category)) {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        }
    });
}

function renderTools(tools) {
    const toolsList = document.getElementById('toolsList');
    
    if (tools.length === 0) {
        toolsList.innerHTML = '<div class="empty-state"><p>No tools found. Try adjusting your filters.</p></div>';
        return;
    }

    toolsList.innerHTML = tools.map(tool => `
        <div class="tool-card" onclick="openToolDetails(${tool.id})">
            <h3>${escapeHtml(tool.name)}</h3>
            <p>${escapeHtml(tool.use_case)}</p>
            <div class="tool-info">
                <span class="tool-badge tool-category">${escapeHtml(tool.category)}</span>
                <span class="tool-badge tool-pricing">${escapeHtml(tool.pricing_type)}</span>
                <span class="tool-rating">★ ${tool.rating.toFixed(1)}</span>
            </div>
            <div class="tool-card-actions">
                <button class="btn btn-primary" style="width: 100%;">View Details</button>
            </div>
        </div>
    `).join('');
}

// ==========================================
// Tool Details & Reviews
// ==========================================

let selectedToolId = null;

function openToolDetails(toolId) {
    selectedToolId = toolId;
    const modal = document.getElementById('toolModal');
    
    // Find tool data
    const toolCards = document.querySelectorAll('.tool-card');
    let toolData = null;
    
    // Get tool data from API or from the card
    document.querySelectorAll('.tool-card').forEach((card, index) => {
        if (card.querySelector('h3')) {
            // This is a simplified approach; ideally fetch from API
        }
    });

    // For now, show a loading state and fetch details
    const detailsContainer = document.getElementById('toolDetails');
    detailsContainer.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    modal.classList.add('active');

    // Fetch tool details (we'll use the tools list again)
    apiCall('/tools').then(tools => {
        const tool = tools.find(t => t.id === toolId);
        if (tool) {
            renderToolDetails(tool);
        }
    });
}

function renderToolDetails(tool) {
    const detailsContainer = document.getElementById('toolDetails');
    detailsContainer.innerHTML = `
        <div class="tool-details-content">
            <h2>${escapeHtml(tool.name)}</h2>
            <p><strong>Category:</strong> ${escapeHtml(tool.category)}</p>
            <p><strong>Pricing:</strong> ${escapeHtml(tool.pricing_type)}</p>
            <p><strong>Rating:</strong> ${'★'.repeat(Math.round(tool.rating))} (${tool.rating.toFixed(1)})</p>
            <h3>Use Case</h3>
            <p>${escapeHtml(tool.use_case)}</p>
            
            <div class="review-form">
                <h3>Submit a Review</h3>
                <div class="form-group">
                    <label>Your Rating:</label>
                    <div class="rating-stars" id="ratingStars">
                        ${[1, 2, 3, 4, 5].map(i => `
                            <span class="star" data-rating="${i}">★</span>
                        `).join('')}
                    </div>
                </div>
                <div class="form-group">
                    <label for="reviewComment">Your Comment:</label>
                    <textarea id="reviewComment" placeholder="Share your thoughts..."></textarea>
                </div>
                <button class="btn btn-primary" onclick="submitReview()">Submit Review</button>
            </div>
        </div>
    `;

    // Rating stars interaction
    let selectedRating = 0;
    document.querySelectorAll('.rating-stars .star').forEach(star => {
        star.addEventListener('click', function() {
            selectedRating = parseInt(this.dataset.rating);
            updateStarDisplay(selectedRating);
        });

        star.addEventListener('mouseover', function() {
            const rating = parseInt(this.dataset.rating);
            updateStarDisplay(rating);
        });
    });

    document.getElementById('ratingStars').addEventListener('mouseleave', () => {
        updateStarDisplay(selectedRating);
    });

    function updateStarDisplay(rating) {
        document.querySelectorAll('.rating-stars .star').forEach((star, index) => {
            if (index < rating) {
                star.classList.add('active');
            } else {
                star.classList.remove('active');
            }
        });
    }
}

async function submitReview() {
    const rating = document.querySelectorAll('.rating-stars .star.active').length;
    const commentElement = document.getElementById('reviewComment');
    const comment = commentElement ? commentElement.value : '';

    if (!selectedToolId) {
        showToast('No tool selected', 'error');
        return;
    }

    if (rating === 0) {
        showToast('Please select a rating', 'error');
        return;
    }

    try {
        const response = await apiCall('/review', {
            method: 'POST',
            body: JSON.stringify({
                tool_id: selectedToolId,
                user_rating: rating,
                comment: comment || null
            })
        });

        showToast('Review submitted successfully!', 'success');
        const modal = document.getElementById('toolModal');
        if (modal) {
            modal.classList.remove('active');
        }
        selectedToolId = null;
        
        setTimeout(() => loadTools(), 500);
    } catch (error) {
        console.error('Review submission error:', error);
        showToast('Failed to submit review: ' + error.message, 'error');
    }
}

function showEditToolModal(tool) {
    const modal = document.getElementById('toolModal');
    const detailsContainer = document.getElementById('toolDetails');
    
    detailsContainer.innerHTML = `
        <div class="tool-details-content">
            <h2>Edit Tool</h2>
            <form id="editToolForm" class="form">
                <div class="form-group">
                    <label for="editToolName">Tool Name:</label>
                    <input type="text" id="editToolName" value="${escapeHtml(tool.name)}" required>
                </div>
                <div class="form-group">
                    <label for="editToolUseCase">Use Case:</label>
                    <textarea id="editToolUseCase" required>${escapeHtml(tool.use_case)}</textarea>
                </div>
                <div class="form-group">
                    <label for="editToolCategory">Category:</label>
                    <input type="text" id="editToolCategory" value="${escapeHtml(tool.category)}" required>
                </div>
                <div class="form-group">
                    <label for="editToolPricing">Pricing Type:</label>
                    <select id="editToolPricing" required>
                        <option value="Free" ${tool.pricing_type === 'Free' ? 'selected' : ''}>Free</option>
                        <option value="Paid" ${tool.pricing_type === 'Paid' ? 'selected' : ''}>Paid</option>
                        <option value="Subscription" ${tool.pricing_type === 'Subscription' ? 'selected' : ''}>Subscription</option>
                    </select>
                </div>
                <button type="submit" class="btn btn-primary">Save Changes</button>
                <button type="button" class="btn btn-secondary" onclick="document.getElementById('toolModal').classList.remove('active')">Cancel</button>
            </form>
        </div>
    `;

    modal.classList.add('active');

    document.getElementById('editToolForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const updatedTool = {
            name: document.getElementById('editToolName').value,
            use_case: document.getElementById('editToolUseCase').value,
            category: document.getElementById('editToolCategory').value,
            pricing_type: document.getElementById('editToolPricing').value
        };

        try {
            await apiCall(`/admin/tool/${tool.id}`, {
                method: 'PUT',
                body: JSON.stringify(updatedTool)
            });

            showToast('Tool updated successfully!', 'success');
            modal.classList.remove('active');
            loadAdminTools();
        } catch (error) {
            showToast('Failed to update tool: ' + error.message, 'error');
        }
    });
}

// Modal close
document.querySelector('.close').addEventListener('click', () => {
    document.getElementById('toolModal').classList.remove('active');
});

window.addEventListener('click', (event) => {
    const modal = document.getElementById('toolModal');
    if (event.target === modal) {
        modal.classList.remove('active');
    }
});

// ==========================================
// Filters
// ==========================================

document.getElementById('applyFiltersBtn').addEventListener('click', () => {
    const filters = {
        category: document.getElementById('categoryFilter').value,
        pricing: document.getElementById('pricingFilter').value,
        min_rating: document.getElementById('ratingFilter').value
    };

    loadTools(filters);
});

// ==========================================
// Admin Authentication
// ==========================================

document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;

    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);

        const response = await fetch(`${API_BASE_URL}/admin/login`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Login failed');
        }

        authToken = data.access_token;
        adminUsername = username;
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('adminUsername', adminUsername);

        showToast('Admin login successful!', 'success');
        updateNavigation();
        showAdminDashboard();
    } catch (error) {
        showToast('Login failed: ' + error.message, 'error');
    }
});

document.getElementById('toggleCreateAdmin').addEventListener('click', () => {
    document.getElementById('adminLoginSection').style.display = 'none';
    document.getElementById('adminCreateSection').style.display = 'block';
});

document.getElementById('toggleBackToLogin').addEventListener('click', () => {
    document.getElementById('adminCreateSection').style.display = 'none';
    document.getElementById('adminLoginSection').style.display = 'block';
});

document.getElementById('adminCreateForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('newAdminUsername').value;
    const password = document.getElementById('newAdminPassword').value;

    try {
        await apiCall('/admin/create', {
            method: 'POST',
            body: JSON.stringify({
                username,
                password
            })
        });

        showToast('Admin created successfully! Please login.', 'success');
        document.getElementById('adminCreateSection').style.display = 'none';
        document.getElementById('adminLoginSection').style.display = 'block';
        document.getElementById('adminCreateForm').reset();
    } catch (error) {
        showToast('Failed to create admin: ' + error.message, 'error');
    }
});

function showAdminDashboard() {
    document.getElementById('adminLoginSection').style.display = 'none';
    document.getElementById('adminCreateSection').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'block';
    loadAdminTools();
    loadReviews();
}

function logout() {
    authToken = null;
    adminUsername = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('adminUsername');
    updateNavigation();
    document.getElementById('adminLoginSection').style.display = 'block';
    document.getElementById('adminDashboard').style.display = 'none';
    showPage('homePage');
    showToast('Logged out successfully', 'info');
}

// ==========================================
// Admin Tools Management
// ==========================================

document.getElementById('addToolForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const tool = {
        name: document.getElementById('toolName').value,
        use_case: document.getElementById('toolUseCase').value,
        category: document.getElementById('toolCategory').value,
        pricing_type: document.getElementById('toolPricing').value
    };

    try {
        await apiCall('/admin/tool', {
            method: 'POST',
            body: JSON.stringify(tool)
        });

        showToast('Tool added successfully!', 'success');
        document.getElementById('addToolForm').reset();
        loadAdminTools();
    } catch (error) {
        showToast('Failed to add tool: ' + error.message, 'error');
    }
});

async function loadAdminTools() {
    try {
        const tools = await apiCall('/tools');
        renderAdminTools(tools);
    } catch (error) {
        showToast('Failed to load tools', 'error');
    }
}

function renderAdminTools(tools) {
    const adminToolsList = document.getElementById('adminToolsList');

    if (tools.length === 0) {
        adminToolsList.innerHTML = '<p>No tools yet.</p>';
        return;
    }

    adminToolsList.innerHTML = tools.map(tool => `
        <div class="admin-tool-item">
            <h4>${escapeHtml(tool.name)}</h4>
            <p><strong>Category:</strong> ${escapeHtml(tool.category)}</p>
            <p><strong>Pricing:</strong> ${escapeHtml(tool.pricing_type)}</p>
            <p><strong>Rating:</strong> ${tool.rating.toFixed(1)}</p>
            <p>${escapeHtml(tool.use_case)}</p>
            <div class="tool-actions">
                <button class="btn btn-secondary" onclick="editTool(${tool.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteTool(${tool.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

async function deleteTool(toolId) {
    if (!confirm('Are you sure you want to delete this tool?')) return;

    try {
        await apiCall(`/admin/tool/${toolId}`, {
            method: 'DELETE'
        });

        showToast('Tool deleted successfully!', 'success');
        loadAdminTools();
    } catch (error) {
        showToast('Failed to delete tool: ' + error.message, 'error');
    }
}

function editTool(toolId) {
    // Find tool data from the current tools list
    apiCall('/tools').then(tools => {
        const tool = tools.find(t => t.id === toolId);
        if (tool) {
            showEditToolModal(tool);
        }
    });
}

// ==========================================
// Admin Reviews Moderation
// ==========================================

async function loadReviews() {
    try {
        const reviews = await apiCall('/admin/reviews');
        renderReviews(reviews);
    } catch (error) {
        console.error('Failed to load reviews:', error);
    }
}

function renderReviews(reviews) {
    const reviewsList = document.getElementById('reviewsList');

    if (reviews.length === 0) {
        reviewsList.innerHTML = '<p>No reviews to moderate.</p>';
        return;
    }

    reviewsList.innerHTML = reviews.map(review => {
        const stars = Math.min(5, Math.max(0, review.rating || 0));
        return `
            <div class="review-item">
                <h4>Review #${review.review_id} - Tool ID: ${review.tool_id}</h4>
                <p><strong>Rating:</strong> ${'★'.repeat(stars)} (${review.rating}/5)</p>
                <p><strong>Comment:</strong> ${escapeHtml(review.comment || 'No comment')}</p>
                <p><strong>Status:</strong> <span style="color: #10b981; font-weight: 600;">${review.status}</span></p>
                <div class="review-actions">
                    ${review.status === 'pending' ? `
                        <button class="btn btn-success" onclick="moderateReview(${review.review_id}, 'approved')">Approve</button>
                        <button class="btn btn-danger" onclick="moderateReview(${review.review_id}, 'rejected')">Reject</button>
                    ` : `
                        <button class="btn btn-secondary" disabled>Already ${review.status}</button>
                    `}
                </div>
            </div>
        `;
    }).join('');
}

async function approveReview(reviewId) {
    try {
        await apiCall(`/admin/review/${reviewId}/approved`, {
            method: 'PUT'
        });

        showToast('Review approved!', 'success');
        loadReviews();
    } catch (error) {
        showToast('Failed to approve review: ' + error.message, 'error');
    }
}

async function rejectReview(reviewId) {
    try {
        await apiCall(`/admin/review/${reviewId}/rejected`, {
            method: 'PUT'
        });

        showToast('Review rejected!', 'success');
        loadReviews();
    } catch (error) {
        showToast('Failed to reject review: ' + error.message, 'error');
    }
}

async function moderateReview(reviewId, status) {
    if (!['approved', 'rejected'].includes(status)) {
        showToast('Invalid status', 'error');
        return;
    }

    try {
        console.log(`Moderating review ${reviewId} with status: ${status}`);
        const response = await apiCall(`/admin/review/${reviewId}/${status}`, {
            method: 'PUT'
        });

        showToast(`Review ${status}!`, 'success');
        await loadReviews();
    } catch (error) {
        console.error('Moderation error:', error);
        showToast(`Failed to ${status} review: ` + error.message, 'error');
    }
}

// ==========================================
// Admin Tabs
// ==========================================

document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;

        document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');

        btn.classList.add('active');
        document.getElementById(tabName + 'Tab').style.display = 'block';

        if (tabName === 'reviews') {
            loadReviews();
        }
    });
});

// ==========================================
// Utility Functions
// ==========================================

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==========================================
// Initialize
// ==========================================

updateNavigation();
showPage('homePage');
