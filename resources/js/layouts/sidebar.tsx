import React, { useState } from 'react';
import { Link as InertiaLink, usePage, router } from '@inertiajs/react';
import { text } from '@/utils/text';
import { sidebarItems } from '@/config/navigation';
import { usePermissions } from '@/hooks/use-permissions';
import type { ISidebarOption } from '@/interfaces';
import type { Permission } from '@/types';
import {
  ChevronRight,
  ExpandMore as ChevronDown,
  Logout,
  MoreVert,
} from '@mui/icons-material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  Avatar,
  Box,
  Collapse,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
const SidebarLink = React.forwardRef<
  HTMLAnchorElement,
  React.ComponentProps<typeof InertiaLink>
>(({ children, ...props }, ref) => (
  <InertiaLink {...props} ref={ref}>
    {children}
  </InertiaLink>
));
SidebarLink.displayName = 'SidebarLink';
const getVisibleItems = (
  items: ISidebarOption[],
  can: (permission: Permission) => boolean,
): ISidebarOption[] =>
  items
    .filter((item) => !item.permission || can(item.permission))
    .map((item) =>
      item.children
        ? { ...item, children: getVisibleItems(item.children, can) }
        : item,
    )
    .filter((item) => !item.children || item.children.length > 0);
const Sidebar = () => {
  const theme = useTheme();
  const { can } = usePermissions();
  const t = text;
  const { url, props: pageProps } = usePage();
  const user = pageProps.auth?.user;
  const pathname = url.split('?')[0];
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    'sidebar.settings': true,
  });
  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const isMenuOpen = Boolean(menuAnchorEl);
  const openMenu = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setMenuAnchorEl(event.currentTarget);
  };
  const closeMenu = () => setMenuAnchorEl(null);
  const toggleSection = (label: string) => {
    setExpandedSections((prev) => ({ ...prev, [label]: !prev[label] }));
  };
  const handleLogout = () => {
    closeMenu();
    router.post('/logout');
  };
  const activeItemSx = {
    color: theme.palette.primary.dark,
    bgcolor: alpha(theme.palette.primary.main, 0.1),
    fontWeight: 600,
    '&:hover': {
      color: theme.palette.primary.dark,
      bgcolor: alpha(theme.palette.primary.main, 0.15),
    },
  };
  const inactiveItemSx = {
    color: theme.palette.text.secondary,
    '&:hover': {
      color: theme.palette.primary.dark,
      bgcolor: alpha(theme.palette.primary.main, 0.06),
    },
  };
  const renderBadge = (badge?: number, isActive?: boolean) =>
    badge ? (
      <Box
        component="span"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 20,
          height: 20,
          borderRadius: '50%',
          fontSize: 11,
          fontWeight: 600,
          bgcolor: isActive
            ? theme.palette.primary.main
            : alpha(theme.palette.primary.main, 0.12),
          color: isActive
            ? theme.palette.primary.contrastText
            : theme.palette.primary.dark,
        }}
      >
        {badge}
      </Box>
    ) : null;
  const renderSidebarItem = (item: ISidebarOption): React.ReactNode => {
    const Icon = item.icon;
    const isExpanded = expandedSections[item.label];
    if (item.children) {
      return (
        <Box key={item.label}>
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => toggleSection(item.label)}
              aria-label={t(item.label)}
              sx={{
                borderRadius: 1,
                px: 1.625,
                py: 1.25,
                minHeight: 44,
                ...inactiveItemSx,
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 33 }}>
                {Icon && <Icon sx={{ fontSize: 19 }} />}
              </ListItemIcon>
              <ListItemText
                primary={t(item.label)}
                sx={{
                  my: 0,
                  '& .MuiTypography-root': { fontSize: 14, lineHeight: 1.5 },
                }}
              />
              {isExpanded ? (
                <ChevronDown sx={{ fontSize: 16 }} />
              ) : (
                <ChevronRight sx={{ fontSize: 16 }} />
              )}
            </ListItemButton>
          </ListItem>
          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <List disablePadding sx={{ pl: 3, mt: 0.25 }}>
              {item.children.map((child) => renderSidebarItem(child))}
            </List>
          </Collapse>
        </Box>
      );
    }
    const isActive =
      item.path === pathname ||
      Boolean(item.path && pathname.startsWith(`${item.path}/`));
    return (
      <ListItem key={item.path ?? item.label} disablePadding>
        <ListItemButton
          component={SidebarLink as React.ElementType}
          href={item.path!}
          aria-label={t(item.label)}
          sx={{
            borderRadius: 1,
            px: 1.625,
            py: 1.25,
            minHeight: 44,
            ...(isActive ? activeItemSx : inactiveItemSx),
          }}
        >
          <ListItemIcon sx={{ color: 'inherit', minWidth: 33 }}>
            {Icon && <Icon sx={{ fontSize: 19 }} />}
          </ListItemIcon>
          <ListItemText
            primary={t(item.label)}
            sx={{
              my: 0,
              '& .MuiTypography-root': {
                fontSize: 14,
                lineHeight: 1.5,
                fontWeight: isActive ? 600 : 450,
              },
            }}
          />
          {renderBadge(item.badge, isActive)}
        </ListItemButton>
      </ListItem>
    );
  };
  return (
    <Box
      component="aside"
      sx={{
        position: 'relative',
        height: '100%',
        flexShrink: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        borderRight: `1px solid ${theme.palette.divider}`,
        zIndex: 30,
        width: 'clamp(195px, 16.8vw, 258px)',
        transition: 'width 200ms ease, transform 200ms ease',
        '@media (max-width:1170px)': { width: 64 },
        '@media (max-width:670px)': { display: 'none' },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          px: 2,
          pt: 2.25,
          pb: 0,
          mb: 2.75,
          '@media (max-width:1170px)': {
            justifyContent: 'center',
            px: 0.75,
            '& .sidebar-brand-copy': { display: 'none' },
          },
        }}
      >
        <Box
          component="span"
          role="img"
          aria-label="T&C 7777"
          sx={{
            width: 32,
            height: 32,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            borderRadius: 2,
            bgcolor: theme.palette.primary.main,
            color: '#fff',
          }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            width="32"
            height="32"
            style={{ padding: 5 }}
          >
            <path
              d="M2 5l6-3 5 3-6 3zM2 5v13l6 4 14-8V7l-5-3-5 3v6l-5 3V8M7 16l5 3M12 7l5 3 5-3M17 10v6M12 13l5 3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Box>
        <Box className="sidebar-brand-copy" sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: 'Inter, system-ui, sans-serif',
              color: theme.palette.text.primary,
              fontSize: 17,
              fontWeight: 700,
              lineHeight: 1.3,
              whiteSpace: 'nowrap',
            }}
          >
            T&amp;C 7777
          </Typography>
        </Box>
      </Box>

      <Box
        component="nav"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          px: 1.5,
          py: 0.5,
          '&::-webkit-scrollbar': { width: 5 },
          '&::-webkit-scrollbar-thumb': {
            borderRadius: 999,
            bgcolor: alpha(theme.palette.text.secondary, 0.25),
          },
          '@media (max-width:1170px)': {
            px: 0.75,
            '& .MuiListItemText-root': { display: 'none' },
            '& .MuiListItemButton-root:hover::after, & .MuiListItemButton-root:focus-visible::after': {
              content: 'attr(aria-label)',
              position: 'absolute',
              left: 'calc(100% + 10px)',
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 50,
              px: 1.25,
              py: 0.75,
              borderRadius: 1.5,
              bgcolor: theme.palette.text.primary,
              color: theme.palette.background.paper,
              fontSize: 12,
              whiteSpace: 'nowrap',
              boxShadow: theme.shadows[3],
              pointerEvents: 'none',
            },
            '& .MuiListItemIcon-root': {
              minWidth: 0,
              justifyContent: 'center',
            },
            '& .MuiListItemButton-root': {
              position: 'relative',
              justifyContent: 'center',
              px: 0.5,
              py: 1.25,
            },
            '& .MuiListItemButton-root > .MuiSvgIcon-root:last-child': {
              display: 'none',
            },
          },
        }}
      >
        <List sx={{ p: 0 }}>
          {getVisibleItems(sidebarItems, can).map((item) =>
            renderSidebarItem(item),
          )}
        </List>
      </Box>

      <Box
        sx={{
          borderTop: '1px solid #e3e9ed',
          px: 1,
          py: 1.25,
          '@media (max-width:1170px)': {
            px: 0.5,
            '& .MuiListItemText-root': { display: 'none' },
            '& .MuiListItemButton-root': { justifyContent: 'center', px: 0.5 },
            '& .MuiAvatar-root': { mr: 0 },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ListItemButton
            onClick={() => router.visit('/profile')}
            aria-label={`Profile: ${user?.name ?? 'User'}`}
            sx={{
              borderRadius: 2,
              px: 1.5,
              py: 1,
              flex: 1,
              minWidth: 0,
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.06) },
            }}
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                flexShrink: 0,
                bgcolor: theme.palette.primary.main,
                fontSize: 12,
                fontWeight: 600,
                mr: 1.5,
              }}
            >
              {(user?.name ?? 'U').charAt(0).toUpperCase()}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: theme.palette.text.primary,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user?.name ?? 'User'}
              </Typography>
              <Typography
                sx={{
                  color: theme.palette.text.secondary,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user?.email ?? ''}
              </Typography>
            </Box>
          </ListItemButton>
          <IconButton
            aria-label={'More options'}
            aria-haspopup="true"
            aria-expanded={isMenuOpen ? 'true' : undefined}
            onClick={openMenu}
            sx={{ color: theme.palette.text.secondary, flexShrink: 0 }}
          >
            <MoreVert fontSize="small" />
          </IconButton>
        </Box>
        <Menu
          anchorEl={menuAnchorEl}
          open={isMenuOpen}
          onClose={closeMenu}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          slotProps={{ paper: { sx: { minWidth: 180 } } }}
        >
          <MenuItem
            onClick={handleLogout}
            sx={{
              gap: 1.5,
              color: theme.palette.error.main,
              '&:hover': {
                bgcolor: alpha(theme.palette.error.main, 0.08),
              },
            }}
          >
            <Logout fontSize="small" />
            <Typography color="inherit">{'Logout'}</Typography>
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
};
export default Sidebar;
