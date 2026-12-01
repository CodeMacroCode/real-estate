import React from 'react';
import { redirect } from 'next/navigation';
import { getServerAuthContext } from '@/lib/auth/session';
import { RoleGuideClient } from './RoleGuideClient';

export const dynamic = 'force-dynamic';

export default async function RoleGuidePage() {
  const authContext = await getServerAuthContext();
  if (!authContext) {
    redirect('/login');
  }

  return <RoleGuideClient currentUserRoleSlug={authContext.role?.slug || ''} />;
}
