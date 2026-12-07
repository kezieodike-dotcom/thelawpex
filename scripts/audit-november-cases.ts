import { NOVEMBER_CASES } from '../src/data/novemberCases';
import { auditReviewedBatch } from './audit-reviewed-batch';

await auditReviewedBatch('november', NOVEMBER_CASES);
