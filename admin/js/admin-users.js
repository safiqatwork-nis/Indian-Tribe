/**
 * Admin User Management Script
 */

document.addEventListener('DOMContentLoaded', () => {
    // Determine Admin API Base URL
    // existing API_BASE in config.js points to .../routes/auth/shop
    // We need .../routes/auth/admin
    const ADMIN_API_BASE = typeof window.API_BASE !== 'undefined' 
        ? window.API_BASE.replace('/shop', '/admin') 
        : "https://indiantribe.brandmindz.com/routes/auth/admin";

    const userTableBody = document.getElementById('userTableBody');
    const userLoading = document.getElementById('userLoading');
    const userTableWrapper = document.getElementById('userTableWrapper');
    const userCountBadge = document.getElementById('userCount');
    const sidebarLink = document.querySelector('a[data-target="users"]');

    // Fetch and Display Users
    async function fetchUsers() {
        showLoading(true);
        try {
            const response = await fetch(`${ADMIN_API_BASE}/get-users`);
            const data = await response.json();

            if (data.success) {
                renderUsers(data.data);
                updateCount(data.data.length);
            } else {
                console.error('Failed to fetch users:', data.message);
                showError('Failed to load users: ' + data.message);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
            showError('An error occurred while loading users.');
        } finally {
            showLoading(false);
        }
    }

    // Render User Table Rows
    function renderUsers(users) {
        userTableBody.innerHTML = '';
        
        if (users.length === 0) {
            userTableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No users found.</td></tr>';
            return;
        }

        users.forEach((user, index) => {
            const roleBadge = getRoleBadge(user.role);
            const statusBadge = getStatusBadge(user.status);
            const joinedDate = new Date(user.created_at).toLocaleDateString();

            const row = `
                <tr>
                    <td>${index + 1}</td>
                    <td class="fw-bold">${user.name || 'N/A'}</td>
                    <td>${user.email || 'N/A'}</td>
                    <td>${user.phone || 'N/A'}</td>
                    <td>${roleBadge}</td>
                    <td>${statusBadge}</td>
                    <td>${joinedDate}</td>
                </tr>
            `;
            userTableBody.innerHTML += row;
        });
    }

    // Helper: Role Badge
    function getRoleBadge(role) {
        if (role === 'admin') {
            return '<span class="badge bg-danger">Admin</span>';
        }
        return '<span class="badge bg-secondary">User</span>';
    }

    // Helper: Status Badge
    function getStatusBadge(status) {
        if (status === 'active') {
            return '<span class="badge bg-success">Active</span>';
        } else if (status === 'inactive') {
            return '<span class="badge bg-warning text-dark">Inactive</span>';
        }
        return '<span class="badge bg-secondary">' + (status || 'Unknown') + '</span>';
    }

    // Helper: Update Count
    function updateCount(count) {
        if (userCountBadge) {
            userCountBadge.textContent = `${count} Users`;
        }
    }

    // Helper: Show/Hide Loading
    function showLoading(isLoading) {
        if (isLoading) {
            userLoading.classList.remove('d-none');
            userTableWrapper.classList.add('d-none');
        } else {
            userLoading.classList.add('d-none');
            userTableWrapper.classList.remove('d-none');
        }
    }

    // Helper: Show Error (Simple alert or console for now)
    function showError(msg) {
        userTableBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${msg}</td></tr>`;
    }

    // Event Listener: Load data when "Users" section is activated
    // The main script.js likely handles section toggling via 'data-target' on sidebar links.
    // We can hook into the click event on the specific link to refresh data.
    if (sidebarLink) {
        sidebarLink.addEventListener('click', () => {
            // Slight delay to allow UI switch (frontend pattern)
            setTimeout(fetchUsers, 100);
        });
    }
});
