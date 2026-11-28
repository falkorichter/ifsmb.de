# frozen_string_literal: true

# Slideshow of a project (_layouts/project.html, assets/js/diashow.js): every photo of the posts that belong to the
# project, oldest post first – posts with the project's event_tag in `tags`, and posts linked either way (`linked` of
# the post names the project, or `linked` of the project names the post). Encrypted posts are left out.
#
# Sets page.diashow = [{ "src", "alt", "post", "url", "date" }, …] on each project (empty list: no button). Photos
# come from the post's Markdown (![alt](/assets/images/…)) and its title image (`image`), without -social/-600w
# variants; the alt text is shown as caption.
module Diashow
  IMG_RE = %r{!\[([^\]]*)\]\((/assets/images/[^)\s]+\.(?:jpe?g|png|webp|gif))\)}i.freeze

  module_function

  def list(value)
    Array(value).flatten.compact.map(&:to_s)
  end

  def norm(url)
    u = url.to_s.sub(%r{\Ahttps?://[^/]+}, '').sub(/[#?].*\z/, '')
    u.end_with?('/') ? u : "#{u}/"
  end

  def photos(post)
    out = []
    post.content.to_s.scan(IMG_RE) { |alt, src| out << [src, alt] }
    img = post.data['image'].to_s
    out.unshift([img, post.data['image_alt'] || post.data['title']]) if img.start_with?('/assets/images/') && !img.end_with?('.svg')
    out.reject { |src, _| src =~ /-(social|600w)\.[a-z]+\z/i }.uniq { |src, _| src }
  end

  def build(site)
    posts = site.posts.docs.reject { |p| p.data['encrypted'] }
    site.collections['projects']&.docs&.each do |project|
      tag = project.data['event_tag'].to_s
      url = norm(project.url)
      linked_from_project = list(project.data['linked']).map { |u| norm(u) }
      mine = posts.select do |p|
        (!tag.empty? && list(p.data['tags']).include?(tag)) ||
          list(p.data['linked']).map { |u| norm(u) }.include?(url) ||
          linked_from_project.include?(norm(p.url))
      end
      project.data['diashow'] = mine.sort_by(&:date).flat_map do |p|
        photos(p).map do |src, alt|
          { 'src' => src, 'alt' => alt.to_s.strip, 'post' => p.data['title'].to_s, 'url' => p.url, 'date' => p.date.strftime('%d.%m.%Y') }
        end
      end
    end
  end
end

Jekyll::Hooks.register :site, :pre_render do |site|
  Diashow.build(site)
end
