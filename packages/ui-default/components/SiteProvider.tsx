import { createTheme, MantineProvider, Notification as MantineNotification } from '@mantine/core';
import React from 'react';

const theme = createTheme({
  fontFamily: 'var(--ax-font-body)',
  fontFamilyMonospace: 'var(--ax-font-mono)',
  headings: { fontFamily: 'var(--ax-font-head)' },
  components: {
    Notification: MantineNotification.extend({
      classNames: { closeButton: 'mantine-notifications-close-button' },
      styles: {
        root: { paddingInlineStart: 'var(--ax-space-md)' },
        title: { color: 'var(--ax-ink)', fontSize: 'var(--mantine-font-size-md)' },
        icon: { fontSize: '24px', marginInlineEnd: 'var(--mantine-spacing-xs)' },
        description: { color: 'var(--ax-text-2)' },
        closeButton: { color: 'var(--ax-ink)' },
      },
    }),
  },
});

// One scheme for every independently mounted React root, including portals.
export default function SiteProvider({ children }: React.PropsWithChildren) {
  return <MantineProvider theme={theme} forceColorScheme="light">{children}</MantineProvider>;
}
