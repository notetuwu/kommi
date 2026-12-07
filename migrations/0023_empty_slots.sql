-- Saving a type with its slots left empty stored 0 instead of "no limit", which showed the type as full.
-- Nobody sets 0 on purpose (switching the type off hides it), so those go back to no limit.
UPDATE commission_types SET slots = NULL WHERE slots = 0;
