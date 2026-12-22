import { t } from '../../i18n';
import { Link, NavLink, Outlet, matchPath, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Bug,
  LayoutDashboard,
  Route as RouteIcon,
  Swords,
  TicketPercent,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import LanguageLink from '../../components/LanguageLink';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAdminAccess } from './adminAccess';
import PageBackdrop from '../../components/PageBackdrop';
import RateLimitNotice from '../../components/RateLimitNotice';
import { pageScene, sceneStyle } from '../../lib/pageScenery';

interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  match: string[];
  adminOnly?: boolean;
  children?: { title: string; to: string; match: string[]; exclude?: string[] }[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    label: t('Przegląd'),
    items: [{ title: t('Pulpit'), to: '/admin', icon: LayoutDashboard, match: ['/admin'], adminOnly: true }],
  },
  {
    label: t('Treści'),
    items: [
      {
        title: t('Ścieżki'),
        to: '/admin/paths',
        icon: RouteIcon,
        match: ['/admin/paths/*'],
        children: [
          { title: t('Lista ścieżek'), to: '/admin/paths', match: ['/admin/paths', '/admin/paths/:pathId'], exclude: ['/admin/paths/rooms'] },
          { title: t('Pokoje'), to: '/admin/paths/rooms', match: ['/admin/paths/rooms/*'] },
        ],
      },
    ],
  },
  {
    label: 'Arena',
    items: [{ title: t('Pytania areny'), to: '/admin/arena/questions', icon: Swords, match: ['/admin/arena/questions'], adminOnly: true }],
  },
  {
    label: 'Premium',
    items: [{ title: t('Kody promocyjne'), to: '/admin/promo-codes', icon: TicketPercent, match: ['/admin/promo-codes'], adminOnly: true }],
  },
  {
    label: t('Społeczność'),
    items: [
      { title: t('Użytkownicy'), to: '/admin/users', icon: Users, match: ['/admin/users'], adminOnly: true },
      { title: t('Zgłoszenia błędów'), to: '/admin/bug-reports', icon: Bug, match: ['/admin/bug-reports'], adminOnly: true },
    ],
  },
];

function matches(pathname: string, patterns: string[], exclude: string[] = []) {
  if (exclude.some((pattern) => matchPath({ path: pattern, end: false }, pathname))) return false;
  return patterns.some((pattern) => matchPath({ path: pattern, end: true }, pathname));
}

function visibleNavigation(isAdmin: boolean) {
  return navigation
    .map((group) => ({ ...group, items: group.items.filter((item) => isAdmin || !item.adminOnly) }))
    .filter((group) => group.items.length > 0);
}

function currentSectionTitle(pathname: string, isAdmin: boolean) {
  for (const group of visibleNavigation(isAdmin)) {
    for (const item of group.items) {
      const child = item.children?.find((entry) => matches(pathname, entry.match, entry.exclude));
      if (child) return child.title;
      if (matches(pathname, item.match)) return item.title;
    }
  }
  return t('Panel');
}

export default function AdminLayout() {
  const { pathname } = useLocation();
  const { isAdmin, username } = useAdminAccess();
  const groups = visibleNavigation(isAdmin);
  const roleLabel = isAdmin ? t('Panel administratora') : t('Panel eksperta');

  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider className="admin-shell bg-background text-foreground">
        <Sidebar collapsible="icon" aria-label={t('Nawigacja panelu')}>
          <SidebarHeader className="h-14 justify-center border-b border-sidebar-border py-0">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  asChild
                  tooltip="Hackademy"
                  className="hover:bg-transparent active:bg-transparent group-data-[collapsible=icon]:justify-center"
                >
                  <Link to={isAdmin ? '/admin' : '/admin/paths'} aria-label={t('Hackademy, {role}', { role: roleLabel.toLowerCase() })}>
                    <img
                      src="/brand-pixel/hackademy-logo-white-web.png"
                      alt=""
                      width={417}
                      height={120}
                      className="h-10 w-auto invert group-data-[collapsible=icon]:hidden dark:invert-0"
                    />
                    <img
                      src="/brand-pixel/hackademy-mark-color-web.png"
                      alt=""
                      width={72}
                      height={120}
                      className="hidden h-8 w-auto group-data-[collapsible=icon]:block"
                    />
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            {groups.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const active = matches(pathname, item.match);
                      return (
                        <SidebarMenuItem key={item.to}>
                          <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                            <NavLink to={item.to} end>
                              <item.icon aria-hidden="true" />
                              <span>{item.title}</span>
                            </NavLink>
                          </SidebarMenuButton>
                          {item.children && (
                            <SidebarMenuSub>
                              {item.children.map((child) => (
                                <SidebarMenuSubItem key={child.to}>
                                  <SidebarMenuSubButton asChild isActive={matches(pathname, child.match, child.exclude)}>
                                    <NavLink to={child.to} end>
                                      <span>{child.title}</span>
                                    </NavLink>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          )}
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>

          <SidebarFooter className="border-t border-sidebar-border">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={t('Wróć do aplikacji')}>
                  <Link to="/dashboard">
                    <ArrowLeft aria-hidden="true" />
                    <span>{t('Wróć do aplikacji')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            <p className="truncate px-2 pb-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              <span className="font-medium text-sidebar-foreground">{username}</span>
              <span aria-hidden="true"> · </span>
              {roleLabel}
            </p>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        <SidebarInset className="site-canvas min-w-0" data-scene={pageScene(pathname)} style={sceneStyle(pageScene(pathname))}>
          <PageBackdrop />
          <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <SidebarTrigger aria-label={t('Przełącz nawigację')} />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
            <p className="truncate text-sm font-medium" aria-live="polite">{currentSectionTitle(pathname, isAdmin)}</p>
            <div className="ml-auto">
              <LanguageLink short className="nav-language" />
              <ThemeSwitcher />
            </div>
          </header>
          <div className="site-page-content mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
            <Outlet />
          </div>
          <RateLimitNotice />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
