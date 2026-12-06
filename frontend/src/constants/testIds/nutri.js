export const AUTH = {
	tabLogin: 'auth-tab-login',
	tabRegister: 'auth-tab-register',
	error: 'auth-error-message',
	confirmBanner: 'auth-confirm-email-banner',
	resendButton: 'auth-resend-confirmation-button',
	backToLogin: 'auth-back-to-login-button',
};

export const NAV = {
	dashboardLink: 'nav-dashboard-link',
	goalsLink: 'nav-goals-link',
	addMealButton: 'nav-add-meal-button',
	userEmail: 'nav-user-email',
	logoutButton: 'logout-button',
};

export const DASH = {
	page: 'dashboard-page',
	caloriesConsumed: 'dashboard-calories-consumed',
	caloriesGoal: 'dashboard-calories-goal',
	caloriesRemaining: 'dashboard-calories-remaining',
	macroValue: (m) => `dashboard-macro-${m}-value`,
	prevDate: 'prev-date-button',
	nextDate: 'next-date-button',
	todayDate: 'today-date-button',
	dateLabel: 'current-date-label',
	quickAdd: 'dashboard-quick-add-meal-button',
	mealList: 'meal-list',
	emptyState: 'meal-list-empty',
	mealCard: (id) => `meal-card-${id}`,
	mealImage: (id) => `meal-image-${id}`,
	deleteMeal: (id) => `delete-meal-button-${id}`,
	confirmDelete: 'confirm-delete-meal-button',
	loadError: 'dashboard-load-error',
};

export const MEAL_FORM = {
	dialog: 'add-meal-dialog',
	photoInput: 'meal-photo-input',
	photoPreview: 'meal-photo-preview',
	nameInput: 'meal-name-input',
	typeSelect: 'meal-type-select',
	typeOption: (t) => `meal-type-option-${t}`,
	caloriesInput: 'meal-calories-input',
	proteinInput: 'meal-protein-input',
	carbsInput: 'meal-carbs-input',
	fatInput: 'meal-fat-input',
	notesInput: 'meal-notes-input',
	error: 'meal-form-error',
	saveButton: 'save-meal-button',
};

export const GOALS = {
	page: 'goals-page',
	nameInput: 'goals-name-input',
	dietInput: 'goals-diet-input',
	caloriesInput: 'goals-calories-input',
	proteinInput: 'goals-protein-input',
	carbsInput: 'goals-carbs-input',
	fatInput: 'goals-fat-input',
	saveButton: 'save-goals-button',
};
