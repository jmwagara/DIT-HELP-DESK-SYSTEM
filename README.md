<<<<<<< HEAD
# IT Service Desk Management System

A comprehensive IT Service Desk Management System built with **React** (frontend) and **Django REST Framework** (backend). This system provides ticket management, calendar events, user management, document handling, and role-based access control for organizations.

## 🚀 Features

### Core Functionality

- **Ticket Management System**: Create, track, assign, and resolve IT support tickets
- **Role-Based Access Control**: Four distinct user roles (Admin, Support, Technician, User)
- **Calendar Event Management**: Schedule and manage IT events and maintenance
- **Document Management**: Upload, store, and manage documents and attachments
- **Real-time Notifications**: Email notifications for ticket updates and events
- **User Authentication**: Secure JWT-based authentication with account activation
- **Contact & Organization Management**: Manage contacts and organizations
- **Dashboard Analytics**: Role-specific dashboards with relevant metrics

### User Roles & Permissions

#### 🔴 **Admin**

- Complete system administration
- User management (approve, edit, delete users)
- View all tickets and assign them to technicians
- Access to all system features
- User registration and role assignment

#### 🟡 **Support**

- Ticket management and assignment
- Calendar event creation and management
- Contact and organization management
- Document management
- User support coordination

#### 🟢 **Technician**

- View and update assigned tickets
- Ticket resolution and status updates
- Upload ticket attachments
- Basic calendar access

#### 🔵 **User**

- Create and track personal tickets
- View ticket history and status
- Upload attachments to tickets
- Receive notifications

## 🛠️ Technology Stack

### Frontend

- **React 18.3.1** - Modern React with hooks
- **Vite** - Fast build tool and development server
- **React Router DOM** - Client-side routing
- **Axios** - HTTP client with interceptors
- **React Hot Toast** - Toast notifications
- **React Toastify** - Additional notification system
- **Quill** - Rich text editor for ticket descriptions
- **React Data Table** - Advanced data tables
- **FontAwesome & React Icons** - Icon libraries
- **Lucide React** - Modern icon set
- **File Saver** - File download functionality
- **XLSX** - Excel file processing

### Backend

- **Django 5.1.1** - Python web framework
- **Django REST Framework** - API development
- **PostgreSQL** - Primary database
- **JWT Authentication** - Token-based auth with refresh
- **Djoser** - Authentication endpoints
- **CORS Headers** - Cross-origin resource sharing
- **Gunicorn** - WSGI HTTP Server

### Additional Tools

- **ESLint** - Code linting
- **JWT Decode** - Token decoding
- **Python-dotenv** - Environment variables
- **Styled Components** - CSS-in-JS styling

## 📁 Project Structure

```
fyp-project/
├── backend/                    # Django Backend
│   ├── service_api/           # Main Django project
│   │   ├── settings.py        # Django configuration
│   │   ├── urls.py           # URL routing
│   │   └── mail.py           # Email configuration
│   ├── myusers/              # User management app
│   │   ├── models.py         # User models
│   │   ├── views.py          # Authentication views
│   │   ├── serializers.py    # Data serialization
│   │   └── templates/        # Email templates
│   ├── service/              # Main service app
│   │   ├── models.py         # Ticket, Calendar, Document models
│   │   ├── views.py          # API endpoints
│   │   ├── serializers.py    # API serialization
│   │   └── management/       # Custom commands
│   ├── media/                # File uploads
│   └── requirements.txt      # Python dependencies
├── src/                       # React Frontend
│   ├── components/           # Reusable UI components
│   │   ├── Dashboard.jsx     # Main dashboard
│   │   ├── Tickets.jsx       # Ticket management
│   │   ├── Header.jsx        # Navigation header
│   │   └── Sidebar.jsx       # Navigation sidebar
│   ├── pages/                # Main application pages
│   │   ├── Admin/            # Admin panel pages
│   │   ├── Support/          # Support dashboard pages
│   │   ├── Technician/       # Technician pages
│   │   ├── User/             # User dashboard pages
│   │   ├── Login.jsx         # Authentication
│   │   └── Register.jsx      # User registration
│   ├── hooks/                # Custom React hooks
│   │   ├── useAuth.jsx       # Authentication logic
│   │   ├── useCalendar.jsx   # Calendar operations
│   │   └── useDashboard.jsx  # Dashboard data
│   ├── services/             # API service layers
│   │   ├── AuthService.js    # Authentication API
│   │   ├── TicketService.js  # Ticket operations
│   │   └── calendarService.js # Calendar API
│   ├── styles/               # Component-specific CSS
│   └── utils/                # Utility functions
├── public/                   # Static assets
├── scripts/                  # Automation scripts
└── package.json             # Node.js dependencies
```

## 🚦 Getting Started

### Prerequisites

- **Node.js** (v16 or higher)
- **Python** (v3.8 or higher)
- **PostgreSQL** (v12 or higher)
- **Git**

### Backend Setup

1. **Navigate to backend directory**

   ```bash
   cd backend
   ```

2. **Create virtual environment**

   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

4. **Database Configuration**

   - Create PostgreSQL database named `service_desk`
   - Update database credentials in `service_api/settings.py`:

   ```python
   DATABASES = {
       'default': {
           'ENGINE': 'django.db.backends.postgresql',
           'NAME': 'service_desk',
           'USER': 'your_username',
           'PASSWORD': 'your_password',
           'HOST': 'localhost',
           'PORT': '5432',
       }
   }
   ```

5. **Run migrations**

   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

6. **Create superuser**

   ```bash
   python manage.py createsuperuser
   ```

7. **Start development server**
   ```bash
   python manage.py runserver
   ```

### Frontend Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   - Ensure backend is running on `http://localhost:8000`
   - Frontend expects API at `/api/` endpoints

3. **Start development server**

   ```bash
   npm run dev
   ```

4. **Access application**
   - Frontend: `http://localhost:5173`
   - Backend Admin: `http://localhost:8000/admin`

## 📧 Email Configuration

The system uses Gmail SMTP for email notifications. Update in `settings.py`:

```python
EMAIL_HOST_USER = 'your_email@gmail.com'
EMAIL_HOST_PASSWORD = 'your_app_password'  # Use App Password, not regular password
```

## 🎯 Usage Guide

### For Users

1. **Registration**: Register with email verification
2. **Create Tickets**: Submit IT support requests
3. **Track Progress**: Monitor ticket status and updates
4. **Attachments**: Upload files related to issues

### For Technicians

1. **Ticket Assignment**: Receive assigned tickets
2. **Status Updates**: Update ticket progress
3. **Resolution**: Mark tickets as resolved
4. **Communication**: Reply to ticket threads

### For Support Staff

1. **Ticket Management**: Assign tickets to technicians
2. **Calendar Events**: Schedule maintenance and events
3. **Contact Management**: Maintain organizational contacts
4. **Document Library**: Manage shared documents

### For Administrators

1. **User Management**: Approve and manage user accounts
2. **System Overview**: Monitor overall system health
3. **Role Assignment**: Assign user roles and permissions
4. **Analytics**: View system usage statistics

## 🔧 Available Scripts

### Frontend

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Backend

```bash
python manage.py runserver              # Start Django server
python manage.py makemigrations         # Create new migrations
python manage.py migrate                # Apply migrations
python manage.py createsuperuser        # Create admin user
python manage.py collectstatic          # Collect static files
python manage.py send_event_reminders   # Send event reminders
```

## 🔐 Authentication & Security

- **JWT Token Authentication** with automatic refresh
- **Role-based permissions** for API endpoints
- **CORS configuration** for cross-origin requests
- **Email verification** for new accounts
- **Password reset functionality**
- **Session management** with secure cookies

## 📱 Responsive Design

The application is fully responsive and works on:

- Desktop computers
- Tablets
- Mobile phones
- Various screen sizes and orientations

## 🚀 Deployment

### Production Considerations

1. **Environment Variables**: Use environment variables for sensitive data
2. **Database**: Configure production PostgreSQL instance
3. **Static Files**: Set up static file serving
4. **CORS**: Configure appropriate CORS settings
5. **Email**: Set up production email service
6. **SSL**: Enable HTTPS in production

### Build Commands

```bash
# Frontend production build
npm run build

# Backend production setup
pip install gunicorn
python manage.py collectstatic
gunicorn service_api.wsgi:application
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📝 API Documentation

The API follows RESTful conventions with the following main endpoints:

- **Authentication**: `/api/auth/`
- **Users**: `/api/users/`
- **Tickets**: `/api/service/tickets/`
- **Calendar**: `/api/service/calendar-events/`
- **Documents**: `/api/service/documents/`
- **Organizations**: `/api/service/organizations/`
- **Contacts**: `/api/service/contacts/`

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure backend CORS settings include frontend URL
2. **Database Errors**: Check PostgreSQL connection and credentials
3. **Email Issues**: Verify SMTP settings and app passwords
4. **Token Expiry**: Check JWT settings and refresh token logic
5. **File Uploads**: Verify media directory permissions

### Support

For technical support or questions:

- Check existing GitHub issues
- Review API documentation
- Verify configuration settings
- Check console logs for errors

## 📄 License

This project is developed as a Final Year Project (FYP) for educational purposes.

## 🙏 Acknowledgments

- Django REST Framework documentation
- React documentation and community
- PostgreSQL documentation
- All open-source libraries used in this project

---

**Built with ❤️ for efficient IT service management**
=======
# DIT-HELP-DESK-SYSTEM
NEW ONE
>>>>>>> 866d2029bbef0f0cde80c415170a42336e0c1423
