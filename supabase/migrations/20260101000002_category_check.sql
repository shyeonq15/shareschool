-- School-level/category pairing rule, shared by share_posts (migration 3)
-- and club_posts (migration 4, not part of this prototype slice). Kept as a
-- function (rather than duplicating a CHECK per table) so the two tables'
-- constraints can't drift apart. Mirror src/lib/categories/index.ts if this
-- ever changes.
create function is_valid_category(school_level text, category text)
returns boolean
language sql
immutable
as $$
  select case school_level
    when 'elementary' then category in ('수업자료', '학급자료')
    when 'secondary' then category in (
      '국어', '수학', '사회', '영어', '역사', '과학', '기술', '미술', '음악', '체육'
    )
    else false
  end;
$$;
