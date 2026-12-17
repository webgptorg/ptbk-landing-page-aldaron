import type { NextRequest } from 'next/server';
import { handleSecretSubmission } from '@/lib/secrets/secretPublicHandlers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = (request: NextRequest) => handleSecretSubmission(request);
