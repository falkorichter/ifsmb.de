# Keeps the old German addresses alive after the URL folders were renamed to English
# (e.g. /projekte/<name>/ → /projects/<name>/, /kalender/ → /calendar/).
#
# For every page and collection document under one of the new prefixes, this generator adds
# a page at the old address:
#   - HTML pages (…/ or .html) → redirect page (layout `weiterleitung`, `target` = new address)
#   - feeds (.ics, .xml)       → a copy of the feed, because calendar apps and feed readers
#                                can't follow an HTML redirect (e.g. /kalender.ics, /projekte/<name>.ics,
#                                /projekte/<name>/feed.xml, /news/persoenlich/feed.xml)
#
# Hand-written redirect files (layout `weiterleitung`) already live at old addresses and are skipped.
# An old address that is already taken by another page is left alone.
#
# Renamed pages: `old_urls: [/projects/<old name>/, …]` in the front matter lists the addresses a page had before its
# file was renamed (the ✏️ form fills it in, assets/js/neu.js). Each one gets the same treatment, feeds and the German
# folder included: /projects/<old>/ and /projekte/<old>/ redirect, /projects/<old>.ics and …/feed.xml are copies.
require "set"

module IfsmbAlteAdressen
  # new prefix => old prefix; more specific prefixes first
  PREFIXES = [
    ["/projects/archive/", "/projekte/archiv/"],
    ["/projects/personal/", "/projekte/persoenlich/"],
    ["/project/ideas/", "/projekte/ideen/"],
    ["/projects/", "/projekte/"],
    ["/news/personal/", "/news/persoenlich/"],
    ["/calendar.ics", "/kalender.ics"],
    ["/calendar/", "/kalender/"],
    ["/challenges/", "/herausforderungen/"],
    ["/equipment/", "/ausstattung/"],
    ["/partners/", "/partner/"],
    ["/press/", "/presse/"],
    ["/search/", "/suche/"],
    ["/network/", "/netzwerk/"],
    ["/map/", "/karte/"],
    ["/tags/", "/stichworte/"]
  ].freeze

  def self.alte_adresse(url)
    PREFIXES.each do |neu, alt|
      return alt + url.delete_prefix(neu) if url.start_with?(neu)
    end
    nil
  end

  class Generator < Jekyll::Generator
    safe true
    priority :lowest # after the feed generators (termin_ics.rb, beitrag_feeds.rb)

    def generate(site)
      quellen = site.pages.dup
      site.collections.each_value { |c| quellen.concat(c.docs) if c.write? }
      belegt = quellen.map(&:url).to_set
      renamed = renamed_addresses(quellen)

      quellen.each do |q|
        next if q.data["layout"] == "weiterleitung"

        former = renamed.filter_map { |old, new| old + q.url.delete_prefix(new) if q.url.start_with?("#{new}/", "#{new}.") }
        [q.url, *former].flat_map { |url| [url, IfsmbAlteAdressen.alte_adresse(url)] }.each do |alt|
          next if alt.nil? || belegt.include?(alt)

          belegt << alt
          site.pages << (html?(q.url) ? weiterleitung(site, alt, q) : kopie(site, alt, q))
        end
      end
    end

    private

    # [[old address, current address], …] without the slash at the end, from `old_urls`
    def renamed_addresses(sources)
      owner = {}
      sources.flat_map do |s|
        next [] if s.data["layout"] == "weiterleitung"

        file = s.respond_to?(:relative_path) ? s.relative_path : s.url
        Array(s.data["old_urls"]).map(&:to_s).uniq.filter_map do |old|
          unless old.match?(%r{\A/[^\s?#]+/\z})
            raise Jekyll::Errors::FatalException, "old_urls in #{file}: „#{old}“ ist keine Adresse dieser Website (z. B. /projects/alter-name/)."
          end
          next if old == s.url
          if owner[old]
            raise Jekyll::Errors::FatalException, "Alte Adresse #{old} steht in old_urls von #{owner[old]} und #{file} – bitte bei einer Seite entfernen."
          end

          owner[old] = file
          [old.chomp("/"), s.url.chomp("/")]
        end
      end
    end

    def html?(url)
      url.end_with?("/") || url.end_with?(".html")
    end

    # PageWithoutAFile at the given address (…/ → <dir>/index.html)
    def seite(site, url)
      if url.end_with?("/")
        dir, name = url, "index.html"
      else
        dir, name = File.dirname(url), File.basename(url)
      end
      Jekyll::PageWithoutAFile.new(site, site.source, dir.delete_prefix("/"), name)
    end

    def weiterleitung(site, alt, q)
      page = seite(site, alt)
      page.data.merge!(
        "layout" => "weiterleitung",
        "target" => q.url,
        "target_title" => q.data["title"],
        "search" => false,
        "sitemap" => false
      )
      page.content = ""
      page
    end

    def kopie(site, alt, q)
      page = seite(site, alt)
      page.data.merge!(q.data.reject { |k, _| %w[permalink uuid].include?(k) })
      page.data["sitemap"] = false
      page.data["search"] = false
      page.content = q.content.dup
      page
    end
  end
end
