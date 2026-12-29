# Which source files mention a project, a tag or a page – for renaming in the ✏️ form (assets/js/neu.js, rename.js).
#
# Written after the build as /source/references.json:
#   { "projects": { "<file name>": [paths] }, "tags": { "<tag>": [paths] }, "urls": { "/projects/<name>/": [paths] } }
# projects: part_of, related, projects (front matter and the yaml blocks of todos/todo-*.md, there also the older
# German `projekte`); tags: `tags`, plus the display names in _data/tags.yml; urls: addresses of pages that can be renamed.
#
# It only says where to look: the form reads those files fresh from GitHub before it changes them.
require "json"

module IfsmbReferenceIndex
  # collections whose files can be renamed in the form
  RENAMABLE = %w[posts projects equipment challenges].freeze
  PROJECT_KEYS = %w[part_of related projects projekte].freeze
  URL = %r{(?<![\w.-])/(?:projects|equipment|challenges|news/\d{4}/\d{2}/\d{2})/[\w-]+(?=[/.])}

  module_function

  def files(site)
    docs = site.collections.values.flat_map(&:docs).map(&:relative_path)
    pages = site.pages.map { |p| p.respond_to?(:relative_path) ? p.relative_path : nil }
    extra = Dir.glob(["todos/todo-*.md", "_data/**/*.yml"], base: site.source).reject { |f| f.start_with?("_data/i18n/") }
    (docs + pages + extra).compact.map { |f| f.delete_prefix("/") }.uniq.sort
                          .select { |f| f.match?(/\.(md|markdown|html|ya?ml)\z/) && File.file?(File.join(site.source, f)) }
  end

  # values of `key: value`, `key: [a, b]` and block lists, comments ignored
  def list_values(text, keys)
    text.scan(/^[ \t]*(?:#{keys.join("|")}):[ \t]*(.*(?:\n[ \t]*- .*)*)/).flat_map do |(raw)|
      raw.gsub(/(^|\s)#.*$/, "").gsub(/^[ \t]*- /, ",").split(/[\[\],\n]/).map { |v| v.strip.delete(%q("')) }
    end.reject(&:empty?).uniq
  end

  def build(site)
    index = { "projects" => {}, "tags" => {}, "urls" => {} }
    add = ->(kind, key, file) { (index[kind][key] ||= []) << file }
    current = site.collections.slice(*RENAMABLE).values.flat_map(&:docs).to_h { |d| [d.url.chomp("/"), true] }
    files(site).each do |file|
      text = File.read(File.join(site.source, file), encoding: "UTF-8")
      # names only count in the front matter – and in the yaml blocks of the todo files
      head = file.start_with?("todos/") ? text : text[/\A---\n.*?\n---/m].to_s
      list_values(head, PROJECT_KEYS).each { |v| add.call("projects", v, file) }
      list_values(head, %w[tags]).each { |v| add.call("tags", v, file) }
      text.scan(/^([\w-]+):/).flatten.uniq.each { |v| add.call("tags", v, file) } if file == "_data/tags.yml"
      text.scan(URL).uniq.each { |u| add.call("urls", "#{u}/", file) if current[u] }
    end
    index
  end

  Jekyll::Hooks.register :site, :post_write do |site|
    target = File.join(site.dest, "source/references.json")
    FileUtils.mkdir_p(File.dirname(target))
    File.write(target, JSON.generate(build(site)))
  end
end
