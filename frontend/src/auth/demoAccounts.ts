/**
 * Public demo logins, shown on the login page when VITE_DEMO_LOGIN=true.
 * They must match the accounts the backend seed creates with SEED_DEMO_ACCOUNTS=true.
 * These are deliberately public credentials — only enable them on demo deployments.
 */
export interface DemoAccount {
  role: 'ADMIN' | 'CUSTOMER';
  label: string;
  description: string;
  email: string;
  password: string;
}

const env = import.meta.env;

export const DEMO_LOGIN_ENABLED = env.VITE_DEMO_LOGIN === 'true';

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'CUSTOMER',
    label: 'Demo customer',
    description: 'Create events, edit invitation sites, manage guests',
    email: env.VITE_DEMO_CUSTOMER_EMAIL || 'demo-customer@inviteaura.app',
    password: env.VITE_DEMO_CUSTOMER_PASSWORD || 'DemoCustomer2026',
  },
  {
    role: 'ADMIN',
    label: 'Demo admin',
    description: 'Manage templates, categories and customers',
    email: env.VITE_DEMO_ADMIN_EMAIL || 'demo-admin@inviteaura.app',
    password: env.VITE_DEMO_ADMIN_PASSWORD || 'DemoAdmin2026',
  },
];
