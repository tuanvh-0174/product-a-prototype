#!/usr/bin/env bash
# Export the sprint S3 Markdown reports to self-contained HTML (CSS + burndown SVG embedded).
# Usage: bash lab5/scripts/export-sprint-reports-to-html.sh   (run from the repo root)
set -euo pipefail

src=lab5/reports
out=lab5/reports/html
css=lab5/scripts/report-html-style.css
mkdir -p "$out"

export_one() {  # $1 = markdown file name, $2 = page title, $3 = html lang
  pandoc "$src/$1" --from gfm --to html5 --standalone --embed-resources \
    --resource-path="$src" --css "$css" --metadata title="$2" --metadata lang="$3" \
    --variable pagetitle="$2" --template "lab5/scripts/report-html-template.html" \
    --output "$out/${1%.md}.html"
  echo "wrote $out/${1%.md}.html"
}

export_one sprint-s3-progress-report-ja.md "スプリント S3 進捗報告書" ja
export_one sprint-s3-progress-report-vi.md "Báo cáo nội bộ sprint S3" vi
export_one sprint-s3-report-verification.md "Đối chiếu báo cáo S3" vi
