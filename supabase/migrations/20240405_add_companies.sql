-- Create companies table
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT,
    address TEXT,
    registration_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    owner_id UUID REFERENCES auth.users(id)
);

-- Create projects table
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    priority TEXT NOT NULL DEFAULT 'medium',
    budget DECIMAL(10,2) NOT NULL DEFAULT 0,
    spent_budget DECIMAL(10,2) NOT NULL DEFAULT 0,
    progress INTEGER NOT NULL DEFAULT 0,
    leader TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add company_id to existing tables
ALTER TABLE workers ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE projects ADD COLUMN company_id UUID REFERENCES companies(id);

-- Create trigger for updated_at
CREATE TRIGGER update_companies_updated_at
    BEFORE UPDATE ON companies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Create policies for companies
CREATE POLICY "Users can view their own company"
    ON companies FOR SELECT
    USING (auth.uid() = owner_id);

CREATE POLICY "Users can insert their own company"
    ON companies FOR INSERT
    WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own company"
    ON companies FOR UPDATE
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Update policies for workers
DROP POLICY IF EXISTS "Allow authenticated users full access to workers" ON workers;

CREATE POLICY "Users can view their company's workers"
    ON workers FOR SELECT
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can insert workers into their company"
    ON workers FOR INSERT
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can update their company's workers"
    ON workers FOR UPDATE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can delete their company's workers"
    ON workers FOR DELETE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

-- Update policies for projects
CREATE POLICY "Users can view their company's projects"
    ON projects FOR SELECT
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can insert projects into their company"
    ON projects FOR INSERT
    WITH CHECK (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can update their company's projects"
    ON projects FOR UPDATE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    ));

CREATE POLICY "Users can delete their company's projects"
    ON projects FOR DELETE
    USING (company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
    )); 