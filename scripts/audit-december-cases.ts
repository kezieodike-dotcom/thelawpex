import { DECEMBER_CASES } from '../src/data/decemberCases';
import { auditReviewedBatch } from './audit-reviewed-batch';

await auditReviewedBatch('december', DECEMBER_CASES);
