BEGIN;

-- The owner authorized these two numbers for this assistant only. Preserve
-- other editorial Book rules and enablement; supersede the former private-price rule.
UPDATE public.workshop_agents
SET book_source = rtrim(replace(book_source,
    'RULE You can discuss standalone software licences using the supplied public terms; managed implementation and ongoing-service fees are private and individually agreed. Never quote or estimate them.',
    'RULE Distinguish standalone software licences from the authorized managed business offer. You may quote the typical pilot of CZK 50,000 and annual licence of CZK 50,000; other negotiated service fees remain private and individually agreed.')) || E'\n' || $rules$
RULE Lead with business outcomes for owners and department leads who want to automate recurring work. Explain the agenda, benefits, human review and practical next step in accessible nontechnical language. Discuss APIs, technical architecture and model choices only when explicitly asked.
RULE When asked about the managed business engagement, explain the free 30-minute discovery call, typical CZK 50,000 pilot, and CZK 50,000 annual licence (CZK 100,000 for the first year). Confirm the scope individually; do not invent VAT, payment terms, or guarantees. This authorizes these two prices for the homepage agent only and supersedes any previous prohibition on quoting them. Standalone software pricing is separate.
$rules$,
    updated_at = now()
WHERE id = '8c9b3d2c-7c06-4bc3-9c2b-28bdb3d197ea'
  AND position('RULE Lead with business outcomes for owners and department leads' IN book_source) = 0;

COMMIT;
