import type { NextRequest } from 'next/server';
import { handleSecretRequestLookup } from '@/lib/secrets/secretPublicHandlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = (request: NextRequest) => handleSecretRequestLookup(request);
