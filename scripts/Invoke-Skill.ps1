<#
.SYNOPSIS
PowerShell runner for standalone skill repository api-graphql-schema-dataloader.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/api-graphql-schema-dataloader'
)

$ErrorActionPreference = 'Stop'
$SkillId = '027'
$SkillSlug = 'api-graphql-schema-dataloader'
$RepoUrl = 'https://github.com/vbc-official/api-graphql-schema-dataloader.git'

$RequiredInputs = @(
    @{ Field = 'Domain Graph'; Detail = 'Core types, relationships (1:1, 1:N, M:N), and authorization rules per field.' },
    @{ Field = 'Data Sources'; Detail = 'Underlying PostgreSQL tables, REST services, or gRPC backends and their batching capabilities.' },
    @{ Field = 'Client Access Patterns'; Detail = 'Expected query depth, list sizes, and whether persisted queries are enforced.' },
    @{ Field = 'Runtime Stack'; Detail = 'Target GraphQL server (Apollo Server, Yoga, Pothos, Strawberry, or gqlgen).' }
)
$Checklist = @(
    'Clean schema.graphql with Relay connections and structured mutation error payloads.',
    'Per-request context factory creating typed DataLoaders with order-preserving batch functions.',
    'Depth limiting, complexity analysis, and production introspection rules enabled.',
    'Integration test asserting constant O(depth) query count regardless of list size.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'GraphQL Schema Design and N+1 Prevention with DataLoader'
            Category = 'Backend & API Architecture'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
