# Short links: every content page is also reachable at /s/<code>/.
#
#   - `short_link: <code>` in the front matter picks the code (letters, digits, - and _; stored lowercase),
#     e.g. `short_link: ktg` → /s/ktg/
#   - every page with a `uuid` also gets an automatic code: the first 6 hex digits of the uuid
#     (stable, because a uuid never changes – even when the file moves). It keeps working after a
#     `short_link` is added later, so links already shared don't break.
#
# For every code this generator adds a redirect page (layout `weiterleitung`, `short_link: true`) and sets
# `short_url` on the page itself (the chosen code if there is one), so layouts can show it
# (_includes/microdata-info.html).
#
# Rules:
#   - a chosen code may be used only once (case-insensitive) → build error naming both files
#   - a chosen code beats an automatic one; an automatic code that collides (with a chosen code or another
#     automatic one) gets longer (8, 10 … hex digits) and the build warns
#   - redirect pages and overview pages (`search: false`) get no automatic code
require "set"

module IfsmbShortLinks
  PREFIX = "/s/".freeze
  CODE = /\A[a-z0-9][a-z0-9_-]{0,63}\z/
  AUTO_LENGTH = 6

  class Generator < Jekyll::Generator
    safe true
    priority :low # after partner_pages.rb and the feed generators, before alte_adressen.rb (:lowest)

    def generate(site)
      sources = site.pages.dup
      site.collections.each_value { |c| sources.concat(c.docs) if c.write? }
      sources.reject! { |s| s.data["layout"] == "weiterleitung" }

      taken = {} # code => source
      chosen(sources).each do |code, s|
        if (other = taken[code])
          raise Jekyll::Errors::FatalException,
                "Kurzlink /s/#{code}/ ist doppelt vergeben: #{path(other)} und #{path(s)} – bitte bei einem `short_link` ändern."
        end
        taken[code] = s
      end

      automatic(sources).each do |s, hex|
        len = AUTO_LENGTH
        len += 2 while taken.key?(hex[0, len]) && len < hex.length
        code = hex[0, len]
        next Jekyll.logger.warn("Kurzlink:", "kein freier Code für #{path(s)}") if taken.key?(code)

        Jekyll.logger.warn("Kurzlink:", "/s/#{hex[0, AUTO_LENGTH]}/ ist schon vergeben – #{path(s)} bekommt /s/#{code}/") if len > AUTO_LENGTH
        taken[code] = s
      end

      urls = site.pages.map(&:url).to_set
      taken.each do |code, s|
        url = "#{PREFIX}#{code}/"
        if urls.include?(url)
          raise Jekyll::Errors::FatalException, "Kurzlink #{url} (#{path(s)}) ist schon eine eigene Seite."
        end

        s.data["short_url"] = url if s.data["short_url"].nil? || chosen_code?(s, code)
        site.pages << redirect(site, code, s)
      end
    end

    private

    def path(s)
      s.respond_to?(:relative_path) ? s.relative_path : s.url
    end

    # [code, source] for every page with `short_link`, sorted by path (stable error messages)
    def chosen(sources)
      sources.filter_map do |s|
        raw = s.data["short_link"]
        next if raw.nil? || raw.to_s.strip.empty?

        code = normalize(raw)
        unless CODE.match?(code)
          raise Jekyll::Errors::FatalException,
                "Kurzlink „#{raw}“ in #{path(s)}: nur Buchstaben, Ziffern, - und _ (höchstens 64 Zeichen)."
        end
        [code, s]
      end.sort_by { |_, s| path(s) }
    end

    def normalize(raw)
      raw.to_s.strip.downcase.delete_prefix(PREFIX).delete_prefix("/").delete_suffix("/")
    end

    def chosen_code?(s, code)
      !s.data["short_link"].nil? && normalize(s.data["short_link"]) == code
    end

    # [source, hex digits of the uuid] for pages with a uuid,
    # sorted by path so the same set of pages always gets the same codes
    def automatic(sources)
      sources.filter_map do |s|
        next if s.data["search"] == false

        hex = s.data["uuid"].to_s.downcase.delete("-")
        next unless hex.match?(/\A[0-9a-f]{32}\z/)

        [s, hex]
      end.sort_by { |s, _| path(s) }
    end

    def redirect(site, code, s)
      page = Jekyll::PageWithoutAFile.new(site, site.source, "s/#{code}", "index.html")
      page.data.merge!(
        "layout" => "weiterleitung",
        "target" => s.url,
        "target_title" => s.data["title"],
        "short_link" => true,
        "search" => false,
        "sitemap" => false
      )
      page.content = ""
      page
    end
  end
end
