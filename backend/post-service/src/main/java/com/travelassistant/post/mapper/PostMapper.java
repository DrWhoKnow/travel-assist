package com.travelassistant.post.mapper;

import com.travelassistant.post.dto.response.PostResponse;
import com.travelassistant.post.entity.Post;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PostMapper {
    PostResponse toPostResponse(Post post);
}
