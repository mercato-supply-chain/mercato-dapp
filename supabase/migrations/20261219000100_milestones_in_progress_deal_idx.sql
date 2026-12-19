-- Partial index for counting in-progress milestones joined to deals.supplier_id
-- in the supplier dashboard without scanning pending or completed milestones.
create index if not exists idx_milestones_in_progress_deal_id
  on public.milestones (deal_id)
  where status = 'in_progress';
