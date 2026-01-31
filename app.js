// Task & Reward Platform Frontend JavaScript

const API_BASE_URL = 'http://localhost:5000/api';

// Global variables
let currentUser = null;
let currentToken = null;

// DOM elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const navbar = document.getElementById('navbar');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
        currentToken = token;
        currentUser = JSON.parse(user);
        showDashboard();
    } else {
        showAuthSection();
    }

    // Initialize forms
    initializeForms();
});

// Initialize all forms
function initializeForms() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);

    // Register form
    document.getElementById('registerForm').addEventListener('submit', handleRegister);

    // Forgot password form
    document.getElementById('forgotPasswordForm').addEventListener('submit', handleForgotPassword);

    // Profile form
    document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);

    // Change password form
    document.getElementById('changePasswordForm').addEventListener('submit', handleChangePassword);

    // Withdrawal form
    document.getElementById('withdrawalForm').addEventListener('submit', handleWithdrawalRequest);
}

// Authentication functions
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success) {
            currentToken = data.data.token;
            currentUser = data.data.user;

            // Store in localStorage
            localStorage.setItem('token', currentToken);
            localStorage.setItem('user', JSON.stringify(currentUser));

            showDashboard();
            showAlert('Login successful!', 'success');
        } else {
            showAlert(data.message, 'danger');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('Login failed. Please try again.', 'danger');
    }
}

async function handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    if (password !== confirmPassword) {
        showAlert('Passwords do not match', 'danger');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Registration successful! Please login.', 'success');
            showAuthTab('login');
        } else {
            showAlert(data.message, 'danger');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAlert('Registration failed. Please try again.', 'danger');
    }
}

async function handleForgotPassword(e) {
    e.preventDefault();

    const email = document.getElementById('forgotEmail').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const data = await response.json();
        showAlert(data.message, 'info');
    } catch (error) {
        console.error('Forgot password error:', error);
        showAlert('Failed to send reset email. Please try again.', 'danger');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentToken = null;
    currentUser = null;
    showAuthSection();
    showAlert('Logged out successfully', 'info');
}

// UI functions
function showAuthSection() {
    authSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
    document.getElementById('quizzes-section').style.display = 'none';
    document.getElementById('videos-section').style.display = 'none';
    document.getElementById('withdrawals-section').style.display = 'none';
    document.getElementById('profile-section').style.display = 'none';
    navbar.style.display = 'none';
}

function showDashboard() {
    authSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    document.getElementById('quizzes-section').style.display = 'none';
    document.getElementById('videos-section').style.display = 'none';
    document.getElementById('withdrawals-section').style.display = 'none';
    document.getElementById('profile-section').style.display = 'none';
    navbar.style.display = 'block';

    // Update user info in navbar
    document.getElementById('user-name').textContent = currentUser.username;

    // Load dashboard data
    loadDashboardData();
}

function showSection(sectionName) {
    // Hide all sections
    dashboardSection.style.display = 'none';
    document.getElementById('quizzes-section').style.display = 'none';
    document.getElementById('videos-section').style.display = 'none';
    document.getElementById('withdrawals-section').style.display = 'none';
    document.getElementById('profile-section').style.display = 'none';

    // Show selected section
    document.getElementById(`${sectionName}-section`).style.display = 'block';

    // Load section data
    switch(sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'quizzes':
            loadQuizzes();
            break;
        case 'videos':
            loadVideos();
            break;
        case 'withdrawals':
            loadWithdrawals();
            break;
        case 'profile':
            loadProfile();
            break;
    }
}

function showAuthTab(tab) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const forgotForm = document.getElementById('forgot-password-form');

    const loginTab = document.querySelector('[onclick="showAuthTab(\'login\')"]');
    const registerTab = document.querySelector('[onclick="showAuthTab(\'register\')"]');

    if (tab === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        forgotForm.style.display = 'none';
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
    } else if (tab === 'register') {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        forgotForm.style.display = 'none';
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
    } else if (tab === 'forgot') {
        loginForm.style.display = 'none';
        registerForm.style.display = 'none';
        forgotForm.style.display = 'block';
    }
}

function showForgotPassword() {
    showAuthTab('forgot');
}

// API helper functions
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(currentToken && { 'Authorization': `Bearer ${currentToken}` })
        }
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'API request failed');
    }

    return data;
}

// Dashboard functions
async function loadDashboardData() {
    try {
        // Load user profile
        const profileData = await apiRequest('/auth/profile');
        currentUser = profileData.data.user;
        localStorage.setItem('user', JSON.stringify(currentUser));

        // Update dashboard stats
        document.getElementById('user-balance').textContent = currentUser.balance.toFixed(2);
        document.getElementById('user-points').textContent = currentUser.points;

        // Load task statistics
        const tasksData = await apiRequest('/tasks/stats');
        document.getElementById('completed-tasks').textContent = tasksData.data.completedTasks || 0;

        // Load withdrawal statistics
        const withdrawalsData = await apiRequest('/withdrawals');
        const pendingWithdrawals = withdrawalsData.data.withdrawals.filter(w => w.status === 'pending').length;
        document.getElementById('pending-withdrawals').textContent = pendingWithdrawals;

        // Load recent activity
        loadRecentActivity();

    } catch (error) {
        console.error('Load dashboard data error:', error);
        showAlert('Failed to load dashboard data', 'danger');
    }
}

async function loadRecentActivity() {
    try {
        // Load recent tasks
        const tasksResponse = await apiRequest('/tasks?limit=5');
        const withdrawalsResponse = await apiRequest('/withdrawals?limit=5');

        const activities = [];

        // Add task activities
        tasksResponse.data.tasks.forEach(task => {
            activities.push({
                type: 'task',
                title: `Completed ${task.type} task`,
                time: new Date(task.completedAt).toLocaleDateString(),
                icon: task.type
            });
        });

        // Add withdrawal activities
        withdrawalsResponse.data.withdrawals.forEach(withdrawal => {
            activities.push({
                type: 'withdrawal',
                title: `Withdrawal request ${withdrawal.status}`,
                time: new Date(withdrawal.createdAt).toLocaleDateString(),
                icon: 'withdrawal'
            });
        });

        // Sort by time (most recent first)
        activities.sort((a, b) => new Date(b.time) - new Date(a.time));

        const activityContainer = document.getElementById('recent-activity');
        activityContainer.innerHTML = '';

        if (activities.length === 0) {
            activityContainer.innerHTML = '<div class="text-center text-muted">No recent activity</div>';
            return;
        }

        activities.slice(0, 10).forEach(activity => {
            const activityElement = document.createElement('div');
            activityElement.className = 'activity-item d-flex align-items-center';
            activityElement.innerHTML = `
                <div class="activity-icon ${activity.icon} me-3">
                    <i class="fas fa-${activity.icon === 'quiz' ? 'brain' : activity.icon === 'video' ? 'play-circle' : 'money-bill-wave'}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-time">${activity.time}</div>
                </div>
            `;
            activityContainer.appendChild(activityElement);
        });

    } catch (error) {
        console.error('Load recent activity error:', error);
    }
}

// Quiz functions
async function loadQuizzes() {
    try {
        const response = await apiRequest('/quizzes');
        const quizzes = response.data.quizzes;

        const quizzesContainer = document.getElementById('quizzes-list');
        quizzesContainer.innerHTML = '';

        if (quizzes.length === 0) {
            quizzesContainer.innerHTML = '<div class="col-12 text-center text-muted">No quizzes available</div>';
            return;
        }

        quizzes.forEach(quiz => {
            const quizElement = document.createElement('div');
            quizElement.className = 'col-md-4 mb-4';
            quizElement.innerHTML = `
                <div class="card h-100">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${quiz.title}</h5>
                        <p class="card-text text-muted">${quiz.description || 'Test your knowledge and earn points!'}</p>
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <small class="text-muted">Points: ${quiz.points}</small>
                                <small class="text-muted">Questions: ${quiz.questions.length}</small>
                            </div>
                            <button class="btn btn-primary w-100" onclick="startQuiz('${quiz._id}')">
                                Start Quiz
                            </button>
                        </div>
                    </div>
                </div>
            `;
            quizzesContainer.appendChild(quizElement);
        });

    } catch (error) {
        console.error('Load quizzes error:', error);
        showAlert('Failed to load quizzes', 'danger');
    }
}

async function startQuiz(quizId) {
    try {
        const response = await apiRequest(`/quizzes/${quizId}`);
        const quiz = response.data.quiz;

        // Show quiz modal
        const modal = new bootstrap.Modal(document.getElementById('quizModal'));
        const modalTitle = document.getElementById('quizModalTitle');
        const modalContent = document.getElementById('quiz-content');

        modalTitle.textContent = quiz.title;
        modalContent.innerHTML = `
            <div class="quiz-container">
                <div class="progress mb-3">
                    <div class="progress-bar" role="progressbar" style="width: 0%"></div>
                </div>
                <div id="quiz-questions"></div>
                <div class="text-center mt-3">
                    <button id="submit-quiz-btn" class="btn btn-success" style="display: none;">Submit Quiz</button>
                </div>
            </div>
        `;

        let currentQuestionIndex = 0;
        let answers = [];
        const progressBar = modalContent.querySelector('.progress-bar');
        const questionsContainer = document.getElementById('quiz-questions');
        const submitBtn = document.getElementById('submit-quiz-btn');

        function showQuestion(index) {
            const question = quiz.questions[index];
            questionsContainer.innerHTML = `
                <div class="quiz-question mb-4">${question.question}</div>
                <div class="quiz-options">
                    ${question.options.map((option, optionIndex) => `
                        <div class="quiz-option" onclick="selectQuizOption(${optionIndex})">
                            ${option}
                        </div>
                    `).join('')}
                </div>
            `;

            // Update progress
            const progress = ((index + 1) / quiz.questions.length) * 100;
            progressBar.style.width = `${progress}%`;

            // Show submit button on last question
            submitBtn.style.display = index === quiz.questions.length - 1 ? 'inline-block' : 'none';
        }

        window.selectQuizOption = function(optionIndex) {
            // Remove previous selection
            document.querySelectorAll('.quiz-option').forEach(option => {
                option.classList.remove('selected');
            });

            // Select current option
            event.target.classList.add('selected');
            answers[currentQuestionIndex] = optionIndex;
        };

        submitBtn.onclick = async function() {
            if (answers.length !== quiz.questions.length) {
                showAlert('Please answer all questions', 'warning');
                return;
            }

            try {
                const submitResponse = await apiRequest(`/quizzes/${quizId}/submit`, {
                    method: 'POST',
                    body: JSON.stringify({ answers })
                });

                const result = submitResponse.data;

                modalContent.innerHTML = `
                    <div class="text-center">
                        <h4 class="mb-3">${result.passed ? 'Congratulations!' : 'Quiz Completed'}</h4>
                        <div class="row">
                            <div class="col-md-4">
                                <div class="card">
                                    <div class="card-body">
                                        <h3 class="text-primary">${result.score.toFixed(1)}%</h3>
                                        <p>Score</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="card">
                                    <div class="card-body">
                                        <h3 class="text-success">${result.correctAnswers}/${result.totalQuestions}</h3>
                                        <p>Correct Answers</p>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="card">
                                    <div class="card-body">
                                        <h3 class="text-warning">+${result.pointsAwarded}</h3>
                                        <p>Points Earned</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <button class="btn btn-primary mt-3" onclick="location.reload()">Continue</button>
                    </div>
                `;

            } catch (error) {
                console.error('Submit quiz error:', error);
                showAlert('Failed to submit quiz', 'danger');
            }
        };

        showQuestion(0);
        modal.show();

    } catch (error) {
        console.error('Start quiz error:', error);
        showAlert('Failed to load quiz', 'danger');
    }
}

// Video functions
async function loadVideos() {
    try {
        const response = await apiRequest('/videos');
        const videos = response.data.videos;

        const videosContainer = document.getElementById('videos-list');
        videosContainer.innerHTML = '';

        if (videos.length === 0) {
            videosContainer.innerHTML = '<div class="col-12 text-center text-muted">No videos available</div>';
            return;
        }

        videos.forEach(video => {
            const videoElement = document.createElement('div');
            videoElement.className = 'col-md-4 mb-4';
            videoElement.innerHTML = `
                <div class="card h-100">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${video.title}</h5>
                        <p class="card-text text-muted">${video.description || 'Watch this video to earn points!'}</p>
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <small class="text-muted">Points: ${video.points}</small>
                                <small class="text-muted">Duration: ${Math.floor(video.duration / 60)}:${(video.duration % 60).toString().padStart(2, '0')}</small>
                            </div>
                            <button class="btn btn-success w-100" onclick="startVideo('${video._id}')">
                                Watch Video
                            </button>
                        </div>
                    </div>
                </div>
            `;
            videosContainer.appendChild(videoElement);
        });

    } catch (error) {
        console.error('Load videos error:', error);
        showAlert('Failed to load videos', 'danger');
    }
}

async function startVideo(videoId) {
    try {
        // Start watching
        await apiRequest(`/videos/${videoId}/watch`, { method: 'POST' });

        const response = await apiRequest(`/videos/${videoId}`);
        const video = response.data.video;

        // Show video modal
        const modal = new bootstrap.Modal(document.getElementById('videoModal'));
        const modalTitle = document.getElementById('videoModalTitle');
        const modalContent = document.getElementById('video-content');

        modalTitle.textContent = video.title;
        modalContent.innerHTML = `
            <div class="video-container mb-3">
                <video id="video-player" controls>
                    <source src="${video.videoUrl}" type="video/mp4">
                    Your browser does not support the video tag.
                </video>
            </div>
            <div class="video-controls">
                <div class="video-timer mb-2">
                    Watch time: <span id="watch-timer">0:00</span> / ${Math.floor(video.duration / 60)}:${(video.duration % 60).toString().padStart(2, '0')}
                </div>
                <div class="progress mb-3">
                    <div class="progress-bar" role="progressbar" id="video-progress" style="width: 0%"></div>
                </div>
                <button id="complete-video-btn" class="btn btn-success" style="display: none;">
                    Complete & Claim Points
                </button>
            </div>
        `;

        const videoPlayer = document.getElementById('video-player');
        const watchTimer = document.getElementById('watch-timer');
        const progressBar = document.getElementById('video-progress');
        const completeBtn = document.getElementById('complete-video-btn');

        let watchTime = 0;
        let watchInterval;
        let progressInterval;

        videoPlayer.addEventListener('play', () => {
            watchInterval = setInterval(() => {
                watchTime++;
                const minutes = Math.floor(watchTime / 60);
                const seconds = watchTime % 60;
                watchTimer.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

                const progress = (watchTime / video.duration) * 100;
                progressBar.style.width = `${Math.min(progress, 100)}%`;

                // Show complete button when 90% watched
                if (watchTime >= video.duration * 0.9) {
                    completeBtn.style.display = 'inline-block';
                }
            }, 1000);

            progressInterval = setInterval(async () => {
                try {
                    await apiRequest(`/videos/${videoId}/progress`, {
                        method: 'PUT',
                        body: JSON.stringify({ watchTime })
                    });
                } catch (error) {
                    console.error('Update progress error:', error);
                }
            }, 5000); // Update every 5 seconds
        });

        videoPlayer.addEventListener('pause', () => {
            clearInterval(watchInterval);
            clearInterval(progressInterval);
        });

        videoPlayer.addEventListener('ended', () => {
            clearInterval(watchInterval);
            clearInterval(progressInterval);
            completeBtn.style.display = 'inline-block';
        });

        completeBtn.onclick = async function() {
            try {
                const completeResponse = await apiRequest(`/videos/${videoId}/complete`, {
                    method: 'POST'
                });

                modalContent.innerHTML = `
                    <div class="text-center">
                        <h4 class="mb-3">Video Completed!</h4>
                        <div class="card">
                            <div class="card-body">
                                <h3 class="text-success">+${completeResponse.data.pointsAwarded} Points</h3>
                                <p>You have successfully earned points for watching this video.</p>
                            </div>
                        </div>
                        <button class="btn btn-primary mt-3" onclick="location.reload()">Continue</button>
                    </div>
                `;

            } catch (error) {
                console.error('Complete video error:', error);
                showAlert('Failed to complete video', 'danger');
            }
        };

        modal.show();

    } catch (error) {
        console.error('Start video error:', error);
        showAlert('Failed to load video', 'danger');
    }
}

// Withdrawal functions
async function loadWithdrawals() {
    try {
        const response = await apiRequest('/withdrawals');
        const withdrawals = response.data.withdrawals;

        const withdrawalsContainer = document.getElementById('withdrawals-history');
        withdrawalsContainer.innerHTML = '';

        if (withdrawals.length === 0) {
            withdrawalsContainer.innerHTML = '<div class="text-center text-muted">No withdrawal history</div>';
            return;
        }

        withdrawals.forEach(withdrawal => {
            const withdrawalElement = document.createElement('div');
            withdrawalElement.className = 'card mb-3';
            withdrawalElement.innerHTML = `
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6 class="card-title">PKR ${withdrawal.amount.toFixed(2)}</h6>
                            <p class="card-text mb-1">${withdrawal.accountHolderName}</p>
                            <small class="text-muted">${withdrawal.easypaisaNumber}</small>
                        </div>
                        <span class="withdrawal-status status-${withdrawal.status}">
                            ${withdrawal.status}
                        </span>
                    </div>
                    <div class="mt-2">
                        <small class="text-muted">
                            ${new Date(withdrawal.createdAt).toLocaleDateString()}
                        </small>
                    </div>
                    ${withdrawal.rejectionReason ? `<div class="mt-2 text-danger"><small>Reason: ${withdrawal.rejectionReason}</small></div>` : ''}
                </div>
            `;
            withdrawalsContainer.appendChild(withdrawalElement);
        });

    } catch (error) {
        console.error('Load withdrawals error:', error);
        showAlert('Failed to load withdrawal history', 'danger');
    }
}

async function handleWithdrawalRequest(e) {
    e.preventDefault();

    const amount = parseFloat(document.getElementById('withdrawalAmount').value);
    const method = document.getElementById('withdrawalMethod').value;
    const easypaisaNumber = document.getElementById('easypaisaNumber').value;
    const accountHolderName = document.getElementById('accountHolderName').value;

    try {
        const response = await apiRequest('/withdrawals', {
            method: 'POST',
            body: JSON.stringify({
                amount,
                method,
                easypaisaNumber,
                accountHolderName
            })
        });

        showAlert('Withdrawal request submitted successfully!', 'success');
        document.getElementById('withdrawalForm').reset();
        loadWithdrawals();

    } catch (error) {
        console.error('Withdrawal request error:', error);
        showAlert(error.message, 'danger');
    }
}

// Profile functions
async function loadProfile() {
    try {
        const response = await apiRequest('/auth/profile');
        const user = response.data.user;

        document.getElementById('profileFirstName').value = user.profile.firstName || '';
        document.getElementById('profileLastName').value = user.profile.lastName || '';
        document.getElementById('profilePhone').value = user.profile.phone || '';
        document.getElementById('profileAddress').value = user.profile.address || '';

    } catch (error) {
        console.error('Load profile error:', error);
        showAlert('Failed to load profile', 'danger');
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();

    const profileData = {
        firstName: document.getElementById('profileFirstName').value,
        lastName: document.getElementById('profileLastName').value,
        phone: document.getElementById('profilePhone').value,
        address: document.getElementById('profileAddress').value
    };

    try {
        await apiRequest('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });

        showAlert('Profile updated successfully!', 'success');

    } catch (error) {
        console.error('Profile update error:', error);
        showAlert('Failed to update profile', 'danger');
    }
}

async function handleChangePassword(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;

    if (newPassword !== confirmPassword) {
        showAlert('New passwords do not match', 'danger');
        return;
    }

    try {
        await apiRequest('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify({
                currentPassword,
                newPassword
            })
        });

        showAlert('Password changed successfully!', 'success');
        document.getElementById('changePasswordForm').reset();

    } catch (error) {
        console.error('Change password error:', error);
        showAlert(error.message, 'danger');
    }
}

// Utility functions
function showAlert(message, type = 'info') {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());

    const alertElement = document.createElement('div');
    alertElement.className = `alert alert-${type} alert-dismissible fade show`;
    alertElement.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    // Insert at the top of main content
    const mainContent = document.getElementById('main-content');
    mainContent.insertBefore(alertElement, mainContent.firstChild);

    // Auto dismiss after 5 seconds
    setTimeout(() => {
        if (alertElement.parentNode) {
            alertElement.remove();
        }
    }, 5000);
