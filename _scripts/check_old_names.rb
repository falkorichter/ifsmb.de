# frozen_string_literal: true

# After a rename (old_urls in the front matter, see DATA_STRUCTURES.md) nothing may still use the old name as a
# connection: the redirect keeps links working, but part_of, related, projects, tags and linked are compared by name –
# an entry with the old one silently disappears from the page. Typical case: a pull request opened before the rename.
#
#   ruby _scripts/check_old_names.rb

require "yaml"
require "date"

ROOT = File.expand_path(ARGV[0] || "..", ARGV[0] ? Dir.pwd : __dir__)
DIRS = %w[_posts _projects _events _equipment _challenges _team _press].freeze

pages = Dir.glob(DIRS.map { |d| File.join(ROOT, d, "**/*.md") }).sort.filter_map do |f|
  head = File.read(f, encoding: "UTF-8")[/\A---\n(.*?)\n---/m, 1] or next
  [f.delete_prefix("#{ROOT}/"), YAML.safe_load(head, permitted_classes: [Date, Time]) || {}]
end.to_h

names = pages.keys.select { |f| f.start_with?("_projects/") }.map { |f| File.basename(f, ".md") }
event_tags = pages.values.map { |d| d["event_tag"] }.compact
old_urls = {}
old_names = {}
pages.each do |file, data|
  Array(data["old_urls"]).each do |url|
    # renamed back to an earlier name: a post keeps that address in the list (feed id), it is the current one again
    next if url.end_with?("/#{File.basename(file, ".md").sub(/\A\d{4}-\d{2}-\d{2}-/, "")}/")

    old_urls[url] = file
    old = url[%r{\A/projects/([\w-]+)/\z}, 1]
    old_names[old] = file if old && !names.include?(old)
  end
end

errors = pages.flat_map do |file, data|
  by_name = %w[part_of related projects].flat_map { |k| Array(data[k]).select { |v| old_names[v] }.map { |v| [k, v, old_names[v]] } }
  by_tag = Array(data["tags"]).select { |v| old_names[v] && !event_tags.include?(v) }.map { |v| ["tags", v, old_names[v]] }
  by_url = Array(data["linked"]).select { |v| old_urls[v] }.map { |v| ["linked", v, old_urls[v]] }
  (by_name + by_tag + by_url).map { |key, old, now| "  #{file}: #{key} → „#{old}“ heißt jetzt #{now}" }
end

if errors.empty?
  puts "✓ Keine Verbindungen auf alte Namen (#{old_urls.size} alte Adressen)"
else
  puts "✗ Verbindungen auf umbenannte Seiten – bitte den neuen Namen eintragen:"
  puts errors
  exit 1
end
