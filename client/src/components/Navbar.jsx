import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, LayoutDashboard, Search, PlusCircle, Home, UserCircle, Briefcase } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationCenter from './NotificationCenter';

const Navbar = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const [openPath, setOpenPath] = useState(null);
    const isMenuOpen = openPath === location.pathname;
    const setIsMenuOpen = (val) => {
        const next = typeof val === 'function' ? val(isMenuOpen) : val;
        setOpenPath(next ? location.pathname : null);
    };

    const token = localStorage.getItem('token');
    let user = null;
    try {
        user = JSON.parse(localStorage.getItem('user'));
    } catch {
        user = null;
    }

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setOpenPath(null);
        navigate('/', { replace: true });
    };

    const dashboardLink =
        user?.role === 'Citizen' ? '/dashboard' : user?.role === 'Officer' ? '/officer' : '/admin';

    const isActive = (path) =>
        location.pathname === path || (path === '/admin' && location.pathname.startsWith('/admin/'));

    return (
        <header className="sticky top-0 z-[100] bg-[#1E3A8A] text-white shadow-md">
            <div className="tricolor-bar" aria-hidden="true" />
            <nav aria-label="Main navigation" className="container mx-auto px-4 sm:px-6 max-w-7xl h-16 flex items-center justify-between gap-3">
                {/* Brand */}
                <Link
                    to="/"
                    className="flex items-center gap-2.5 min-h-[44px] min-w-0 group"
                    onClick={() => setIsMenuOpen(false)}
                >
                    <div className="bg-white p-1 rounded-lg shadow-sm shrink-0">
                        <img src="/logo.png" alt={t('common.branding.government')} className="h-8 w-8 object-contain" />
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-white font-bold text-xs sm:text-sm tracking-wide leading-tight truncate">
                            {t('common.branding.government')}
                        </span>
                        <span className="text-blue-100 font-medium text-[11px] leading-tight truncate">
                            {t('common.branding.system_name')}
                        </span>
                    </div>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex items-center gap-2">
                    <DesktopLink to="/" active={isActive('/')} icon={<Home size={16} />}>
                        {t('common.nav.home', 'Home')}
                    </DesktopLink>
                    <DesktopLink to="/track" active={isActive('/track')} icon={<Search size={16} />}>
                        {t('common.nav.track_ticket', 'Track Ticket')}
                    </DesktopLink>

                    {token && user ? (
                        <>
                            {user.role === 'Citizen' && (
                                <DesktopLink to="/submit" active={isActive('/submit')} icon={<PlusCircle size={16} />}>
                                    {t('common.nav.submit_grievance', 'File Grievance')}
                                </DesktopLink>
                            )}
                            <DesktopLink to={dashboardLink} active={isActive(dashboardLink)} icon={<LayoutDashboard size={16} />}>
                                {t('common.auth.dashboard')}
                            </DesktopLink>
                        </>
                    ) : (
                        <>
                            <DesktopLink to="/citizen/login" active={isActive('/citizen/login')} icon={<UserCircle size={16} />}>
                                {t('common.nav.citizen_login', 'Citizen Login')}
                            </DesktopLink>
                            <DesktopLink to="/officer/login" active={isActive('/officer/login')} icon={<Briefcase size={16} />}>
                                {t('common.nav.officer_portal', 'Officer Portal')}
                            </DesktopLink>
                        </>
                    )}
                </div>

                {/* Right Controls */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:block">
                        <LanguageSwitcher variant="dark" />
                    </div>

                    {token && user && <NotificationCenter variant="dark" />}

                    {token && user && (
                        <div className="hidden lg:flex items-center gap-2 bg-white/10 pl-3 pr-1.5 py-1 rounded-xl border border-white/15">
                            <div className="text-right max-w-[140px]">
                                <p className="text-xs font-semibold text-white truncate leading-tight">{user.name || user.role}</p>
                                <p className="text-[11px] text-blue-200 leading-tight">{user.role}</p>
                            </div>
                            <button
                                type="button"
                                onClick={handleLogout}
                                aria-label={t('common.auth.logout', 'Logout')}
                                title={t('common.auth.logout', 'Logout')}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-blue-100 hover:text-white hover:bg-red-600/80 transition-colors"
                            >
                                <LogOut size={16} />
                            </button>
                        </div>
                    )}

                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        aria-label={isMenuOpen ? t('common.nav.close_menu', 'Close navigation menu') : t('common.nav.open_menu', 'Open navigation menu')}
                        aria-expanded={isMenuOpen}
                        className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-white hover:bg-white/10 rounded-xl transition-colors"
                        onClick={() => setIsMenuOpen((prev) => !prev)}
                    >
                        {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </nav>

            {/* Mobile Drawer */}
            {isMenuOpen && (
                <div className="lg:hidden border-t border-white/15 bg-[#172554] px-4 py-4 space-y-2 shadow-xl">
                    <div className="sm:hidden pb-2">
                        <LanguageSwitcher variant="dark" className="w-full justify-between" />
                    </div>

                    <MobileLink to="/" active={isActive('/')} onClick={() => setIsMenuOpen(false)}>
                        <Home size={18} /> {t('common.nav.home', 'Home')}
                    </MobileLink>
                    <MobileLink to="/track" active={isActive('/track')} onClick={() => setIsMenuOpen(false)}>
                        <Search size={18} /> {t('common.nav.track_ticket', 'Track Ticket')}
                    </MobileLink>

                    {token && user ? (
                        <>
                            {user.role === 'Citizen' && (
                                <MobileLink to="/submit" active={isActive('/submit')} onClick={() => setIsMenuOpen(false)}>
                                    <PlusCircle size={18} /> {t('common.nav.submit_grievance', 'File Grievance')}
                                </MobileLink>
                            )}
                            <MobileLink to={dashboardLink} active={isActive(dashboardLink)} onClick={() => setIsMenuOpen(false)}>
                                <LayoutDashboard size={18} /> {t('common.auth.dashboard')}
                            </MobileLink>
                            <div className="pt-3 mt-2 border-t border-white/15 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                                    <p className="text-xs text-blue-200">{user.role}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="min-h-[44px] px-4 rounded-xl bg-red-600/90 hover:bg-red-600 text-white text-xs font-semibold flex items-center gap-2 transition-colors shrink-0"
                                >
                                    <LogOut size={16} /> {t('common.auth.logout', 'Logout')}
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <MobileLink to="/citizen/login" active={isActive('/citizen/login')} onClick={() => setIsMenuOpen(false)}>
                                <UserCircle size={18} /> {t('common.nav.citizen_login', 'Citizen Login')}
                            </MobileLink>
                            <MobileLink to="/officer/login" active={isActive('/officer/login')} onClick={() => setIsMenuOpen(false)}>
                                <Briefcase size={18} /> {t('common.nav.officer_portal', 'Officer Portal')}
                            </MobileLink>
                        </>
                    )}
                </div>
            )}
        </header>
    );
};

const DesktopLink = ({ to, active, icon, children }) => (
    <Link
        to={to}
        className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
            active
                ? 'bg-white/20 text-white'
                : 'text-blue-100 hover:text-white hover:bg-white/10'
        }`}
    >
        {icon}
        <span>{children}</span>
    </Link>
);

const MobileLink = ({ to, active, onClick, children }) => (
    <Link
        to={to}
        onClick={onClick}
        className={`flex items-center gap-3 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            active
                ? 'bg-white/20 text-white'
                : 'text-blue-100 hover:text-white hover:bg-white/10'
        }`}
    >
        {children}
    </Link>
);

export default Navbar;
