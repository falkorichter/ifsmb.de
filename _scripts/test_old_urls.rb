# frozen_string_literal: true

# Tests for renamed pages: redirects and feed copies from `old_urls` (_plugins/alte_adressen.rb), the reference index
# (_plugins/reference_index.rb) and _scripts/check_old_names.rb – with a tiny site built in a temporary folder.
#   ruby _scripts/test_old_urls.rb
require "minitest/autorun" # not in the Gemfile: load it before Bundler takes over
require "bundler/setup"
require "tmpdir"
require "open3"
require "json"
require "jekyll"
require_relative "../_plugins/alte_adressen"
require_relative "../_plugins/reference_index"

class OldUrlsTest < Minitest::Test
  LAYOUTS = { "_layouts/weiterleitung.html" => "to:{{ page.target }}" }.freeze

  def build(files)
    Dir.mktmpdir do |dir|
      LAYOUTS.merge(files).each do |path, text|
        FileUtils.mkdir_p(File.dirname(File.join(dir, path)))
        File.write(File.join(dir, path), text)
      end
      config = Jekyll.configuration("source" => dir, "destination" => "#{dir}/_site", "quiet" => true, "disable_disk_cache" => true,
                                    "collections" => { "projects" => { "output" => true, "permalink" => "/projects/:name/" } })
      Jekyll::Site.new(config).process
      yield ->(p) { f = "#{dir}/_site/#{p}"; File.file?(f) ? File.read(f).strip : nil }
    end
  end

  def project(front, body = "Text") = "---\n#{front}\n---\n#{body}\n"

  def test_old_address_redirects_also_the_german_one
    build("_projects/neu.md" => project("old_urls: [/projects/alt/, /projects/aelter/]")) do |read|
      %w[projects/alt projects/aelter projekte/alt projekte/neu].each { |p| assert_equal "to:/projects/neu/", read["#{p}/index.html"], p }
    end
  end

  def test_feeds_of_the_old_address_stay
    feed = "---\npermalink: /projects/neu.ics\n---\nICS"
    build("_projects/neu.md" => project("old_urls: [/projects/alt/]"), "neu.ics" => feed) do |read|
      assert_equal "ICS", read["projects/alt.ics"]
    end
  end

  def test_a_new_page_at_the_old_address_wins
    build("_projects/neu.md" => project("old_urls: [/projects/alt/]"), "_projects/alt.md" => project("title: x", "Neue Seite")) do |read|
      assert_includes read["projects/alt/index.html"], "Neue Seite"
    end
  end

  def test_mistakes_stop_the_build
    [{ "_projects/a.md" => project("old_urls: [projects/alt]") },
     { "_projects/a.md" => project("old_urls: [/projects/alt/]"), "_projects/b.md" => project("old_urls: [/projects/alt/]") }].each do |files|
      assert_raises(Jekyll::Errors::FatalException) { build(files) { nil } }
    end
  end

  def test_renamed_back_the_page_stays_at_its_address
    build("_projects/a.md" => project("old_urls: [/projects/a/, /projects/b/]")) do |read|
      assert_includes read["projects/a/index.html"], "Text"
      assert_equal "to:/projects/a/", read["projects/b/index.html"]
    end
  end

  def test_reference_index
    files = {
      "_projects/a.md" => project("title: A"),
      "_projects/b.md" => project("part_of: a\nrelated:\n  - x # Kommentar\n  - y\ntags: [ktg, 'q']", "[A](/projects/a/#x) https://example.org/projects/a/")
    }
    build(files) do |read|
      index = JSON.parse(read["source/references.json"])
      assert_equal %w[a x y], index["projects"].keys.sort
      assert_equal %w[ktg q], index["tags"].keys.sort
      assert_equal({ "/projects/a/" => ["_projects/b.md"] }, index["urls"])
    end
  end

  def test_check_old_names
    Dir.mktmpdir do |dir|
      FileUtils.mkdir_p(["#{dir}/_projects", "#{dir}/_posts"])
      File.write("#{dir}/_projects/neu.md", project("event_tag: neu\nold_urls: [/projects/alt/]"))
      script = File.join(__dir__, "check_old_names.rb")
      File.write("#{dir}/_posts/2026-01-01-x.md", project("tags: [neu]"))
      assert Open3.capture2e("ruby", script, dir).last.success?
      ["tags: [alt]", "projects: [alt]", "linked: [/projects/alt/]"].each do |front|
        File.write("#{dir}/_posts/2026-01-01-x.md", project(front))
        out, status = Open3.capture2e("ruby", script, dir)
        refute status.success?, front
        assert_includes out, "_posts/2026-01-01-x.md"
      end
      # renamed back: the first address is the current one again
      File.write("#{dir}/_posts/2026-01-01-x.md", project("old_urls: [/news/2026/01/01/x/, /news/2026/01/01/y/]"))
      File.write("#{dir}/_posts/2026-01-02-z.md", project("linked: [/news/2026/01/01/x/]"))
      assert Open3.capture2e("ruby", script, dir).last.success?
    end
  end
end
