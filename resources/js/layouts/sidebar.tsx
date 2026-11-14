import React, { useState } from 'react';
import { Link as InertiaLink, usePage, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { sidebarItems } from '@/config/sidebar';
import { setLang } from '@/i18n';
import type { ISidebarOption } from '@/interfaces/ISidebar';
import {
  ChevronRight,
  ExpandMore as ChevronDown,
  Logout,
  MoreVert,
  Translate,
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

const Sidebar = () => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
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

  const handleToggleLanguage = () => {
    closeMenu();
    setLang(i18n.language === 'km' ? 'en' : 'km');
  };

  const activeGradient = `linear-gradient(to bottom right, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`;

  const activeItemSx = {
    color: theme.palette.primary.contrastText,
    backgroundImage: activeGradient,
    boxShadow: `0 4px 6px -1px ${alpha(theme.palette.primary.main, 0.2)}`,
    borderRight: `2px solid ${theme.palette.primary.main}`,
    '&:hover': {
      color: theme.palette.primary.contrastText,
      backgroundImage: activeGradient,
    },
  };

  const inactiveItemSx = {
    color: theme.palette.text.secondary,
    '&:hover': {
      color: theme.palette.primary.main,
      bgcolor: alpha(theme.palette.primary.main, 0.08),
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
              sx={{
                borderRadius: 1,
                ...inactiveItemSx,
              }}
            >
              <ListItemIcon sx={{ color: 'inherit' }}>
                {Icon && <Icon sx={{ fontSize: 16 }} />}
              </ListItemIcon>
              <ListItemText primary={t(item.label)} sx={{ my: 0 }} />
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

    const isActive = item.path === pathname;

    return (
      <ListItem key={item.path ?? item.label} disablePadding>
        <ListItemButton
          component={SidebarLink as React.ElementType}
          href={item.path!}
          sx={{
            borderRadius: 1,
            ...(isActive ? activeItemSx : inactiveItemSx),
          }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            {Icon && <Icon />}
          </ListItemIcon>
          <ListItemText
            primary={t(item.label)}
            sx={{ my: 0 }}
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
        display: 'flex',
        flexDirection: 'column',
        bgcolor: theme.palette.background.paper,
        borderRight: `1px solid ${theme.palette.divider}`,
        zIndex: 30,
        width: 300,
        transition: 'width 200ms ease',
      }}
    >
      <Box
        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 2 }}
      >
        <Box
          component="img"
          src="/storage/logo-standalone-no-bg.png"
          alt="បន្ទប់ព្យាបាល"
          sx={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: 'Moul',
            }}
          >
            បន្ទប់ព្យាបាល ៧៧៧៧
          </Typography>
        </Box>
      </Box>

      <Box component="nav" sx={{ flex: 1, overflowY: 'auto', px: 2 }}>
        <List>{sidebarItems.map((item) => renderSidebarItem(item))}</List>
      </Box>

      <Box
        sx={{
          borderTop: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
          px: 2,
          py: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ListItemButton
            onClick={() => router.visit('/profile')}
            sx={{
              borderRadius: 1,
              px: 1.5,
              py: 1,
              flex: 1,
              minWidth: 0,
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) },
            }}
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                flexShrink: 0,
                backgroundImage: `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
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
                {user?.name ?? t('common.user')}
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
            aria-label={t('common.moreOptions')}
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
          <MenuItem onClick={handleToggleLanguage} sx={{ gap: 1.5 }}>
            <Translate fontSize="small" />
            <Typography>{t('common.toggleLanguage')}</Typography>
          </MenuItem>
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
            <Typography color="inherit">{t('common.logout')}</Typography>
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
};

export default Sidebar;
