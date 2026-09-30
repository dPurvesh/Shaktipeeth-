-- Migration script to delete the remaining dummy trials by their titles
-- This is more reliable if their IDs were regenerated dynamically.

DELETE FROM public.trials
WHERE title IN (
  'Precision Targeted Therapy Study for EGFR-mutated Advanced Lung Cancer',
  'Immunotherapy Combination Study in Triple-negative Breast Cancer',
  'Rare Sarcoma Registry and Adaptive Therapy Platform',
  'Cellular Therapeutics Feasibility Study in Relapsed Blood Cancers',
  'Antibody-drug Conjugate Study in Platinum-resistant Ovarian Cancer',
  'Perioperative Immunotherapy Study in Resectable Gastric and Gastroesophageal Junction Cancer',
  'Molecularly Guided Therapy Study for Recurrent Glioblastoma',
  'Early-phase Gene Therapy Registry for Transfusion-dependent Beta Thalassemia'
);
