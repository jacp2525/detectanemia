// Sistema de autenticación
class AuthSystem {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('users')) || this.initializeUsers();
        this.currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
        this.assignments = JSON.parse(localStorage.getItem('assignments')) || {};
    }

    initializeUsers() {
        const defaultUsers = [
            {
                id: 'admin',
                email: 'admin@detectanemia.com',
                password: 'admin123',
                nombre: 'Administrador',
                rol: 'admin',
                telefono: '',
                fechaRegistro: new Date().toISOString(),
                activo: true
            }
        ];
        localStorage.setItem('users', JSON.stringify(defaultUsers));
        return defaultUsers;
    }

    register(userData) {
        const { email, password, nombre, rol, telefono } = userData;
        
        if (this.users.find(u => u.email === email)) {
            throw new Error('El email ya está registrado');
        }

        const newUser = {
            id: Date.now().toString(),
            email,
            password,
            nombre,
            rol,
            telefono: telefono || '',
            fechaRegistro: new Date().toISOString(),
            activo: true
        };

        this.users.push(newUser);
        localStorage.setItem('users', JSON.stringify(this.users));
        return newUser;
    }

    login(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (!user) {
            throw new Error('Credenciales incorrectas');
        }
        
        // Verificar si el usuario está activo (excepto admin)
        if (user.rol !== 'admin' && !user.activo) {
            throw new Error('Usuario desactivado');
        }

        this.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        return user;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getUsersByRole(role) {
        return this.users.filter(u => u.rol === role && u.activo);
    }

    assignUsers(adminId, userIds) {
        if (!this.assignments[adminId]) {
            this.assignments[adminId] = [];
        }
        this.assignments[adminId] = [...new Set([...this.assignments[adminId], ...userIds])];
        localStorage.setItem('assignments', JSON.stringify(this.assignments));
    }

    getAssignedUsers(adminId) {
        return this.assignments[adminId] || [];
    }
}

const auth = new AuthSystem();

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Solo verificar redirección si estamos en login.html
    if (window.location.pathname.includes('login.html') && auth.isLoggedIn()) {
        window.location.href = 'dashboard.html';
        return;
    }

    // Solo agregar listeners si los elementos existen
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
        const user = auth.login(email, password);
        showMessage('Login exitoso. Redirigiendo...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const userData = {
        email: formData.get('email'),
        password: formData.get('password'),
        nombre: formData.get('nombre'),
        rol: formData.get('rol'),
        telefono: formData.get('telefono')
    };

    try {
        auth.register(userData);
        showMessage('Registro exitoso. Ahora puedes iniciar sesión.', 'success');
        showLogin();
        document.getElementById('registerForm').reset();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

function showLogin() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
}

function showRegister() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
}

function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}