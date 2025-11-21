-- Drop existing project_workers table if it exists
DROP TABLE IF EXISTS project_workers;

-- Create project_workers join table
CREATE TABLE project_workers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, worker_id)
);

-- Create trigger for updated_at
CREATE TRIGGER update_project_workers_updated_at
    BEFORE UPDATE ON project_workers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE project_workers ENABLE ROW LEVEL SECURITY;

-- Create policies for project_workers
CREATE POLICY "Users can view their company's project workers"
    ON project_workers FOR SELECT
    USING (project_id IN (
        SELECT id FROM projects WHERE company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    ));

CREATE POLICY "Users can insert project workers for their company"
    ON project_workers FOR INSERT
    WITH CHECK (project_id IN (
        SELECT id FROM projects WHERE company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    ));

CREATE POLICY "Users can update their company's project workers"
    ON project_workers FOR UPDATE
    USING (project_id IN (
        SELECT id FROM projects WHERE company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    ));

CREATE POLICY "Users can delete their company's project workers"
    ON project_workers FOR DELETE
    USING (project_id IN (
        SELECT id FROM projects WHERE company_id IN (
            SELECT id FROM companies WHERE owner_id = auth.uid()
        )
    )); 