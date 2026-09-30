-- Migration script to delete the 8 prototype clinical trials from the database

DELETE FROM public.trials
WHERE id IN (
  'precision-lung-mumbai',
  'breast-immunotherapy-delhi',
  'rare-sarcoma-chennai',
  'cart-bengaluru',
  'adc-ovarian-kolkata',
  'gastric-immunotherapy-hyderabad',
  'glioblastoma-precision-pune',
  'thalassemia-gene-therapy-chennai',
  'glioblastoma-pune',
  'gene-therapy-ahmedabad'
);
