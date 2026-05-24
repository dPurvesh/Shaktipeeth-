Param(
  [string]$remoteUrl = "https://github.com/dPurvesh/Shaktipeeth-.git",
  [string]$branch = "main"
)

Write-Host "Checking git repository..."
git rev-parse --is-inside-work-tree 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Error "Not a git repository. Initialize first: git init; git add -A; git commit -m 'Initial commit'"
  exit 1
}

# Ensure working tree is committed
$status = git status --porcelain
if ($status) {
  Write-Host "Uncommitted changes found. Creating a commit..."
  git add -A
  git commit -m "Prepare repository for remote push"
}

# Configure remote
$existing = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host "Remote 'origin' exists: $existing"
  if ($existing -ne $remoteUrl) {
    Write-Host "Updating remote 'origin' to $remoteUrl"
    git remote remove origin
    git remote add origin $remoteUrl
  } else {
    Write-Host "Remote 'origin' already points to the target URL."
  }
} else {
  git remote add origin $remoteUrl
  Write-Host "Added remote origin $remoteUrl"
}

# Ensure branch name
$current = (git rev-parse --abbrev-ref HEAD)
if ($current -ne $branch) {
  Write-Host "Renaming current branch '$current' to '$branch'."
  git branch -M $branch
}

Write-Host "Pushing to $remoteUrl on branch $branch"
git push -u origin $branch

if ($LASTEXITCODE -eq 0) {
  Write-Host "Push successful. Verify repository at: $remoteUrl"
} else {
  Write-Error "Push failed. Ensure you have permission and a valid remote URL. For GitHub use a Personal Access Token if prompted for password."
}
