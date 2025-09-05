-- Database trigger to auto-set Log.completedAt when completed = true
-- This follows the MainTrack specification requirement

CREATE OR REPLACE FUNCTION set_log_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    -- If completed is being set to true and completedAt is null, set it to now
    IF NEW.completed = true AND OLD.completed = false AND NEW.completedAt IS NULL THEN
        NEW.completedAt = NOW();
    END IF;
    
    -- If completed is being set to false, clear completedAt
    IF NEW.completed = false THEN
        NEW.completedAt = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS log_completed_at_trigger ON "Log";
CREATE TRIGGER log_completed_at_trigger
    BEFORE UPDATE ON "Log"
    FOR EACH ROW
    EXECUTE FUNCTION set_log_completed_at();
