#version 410 core

uniform sampler2D ambient_map;
uniform sampler2D diffuse_map;
uniform sampler2D specular_map;
uniform sampler2D bump_map;
uniform sampler2D depth_map;

struct Material {
    vec3 diffuse;
    vec3 specular;
    float specular_exponent;
    float bump_scale;
    bool has_bump_map;
    bool has_normal_map;
    bool has_specular_map;
};

uniform Material material;

const float ambient_alpha = 0.2;

struct Light {
    vec3 position;
    vec3 color;
};

uniform Light light;
uniform vec3 eye;

in vec3 frag_pos;
in vec4 frag_pos_light_space;
in vec2 frag_tex_coords;
in vec3 frag_normal;
in mat3 TBN;

out vec4 final_color;

vec3 calculate_normal_from_bump() {
    float u_dist_for_pixel = 1.0 / textureSize(bump_map, 0).x;
    float v_dist_for_pixel = 1.0 / textureSize(bump_map, 0).y;
    float height_left = texture(
        bump_map, frag_tex_coords + vec2(-1.0 * u_dist_for_pixel, 0.0)
    ).r;
    float height_right = texture(
        bump_map, frag_tex_coords + vec2(1.0 * u_dist_for_pixel, 0.0)
    ).r;
    float height_down = texture(
        bump_map, frag_tex_coords + vec2(0.0, -1.0 * v_dist_for_pixel)
    ).r;
    float height_up = texture(
        bump_map, frag_tex_coords + vec2(0.0, 1.0 * v_dist_for_pixel)
    ).r;
    float dx = (height_right - height_left) * material.bump_scale;
    float dy = (height_up - height_down) * material.bump_scale;
    vec3 normal = vec3(dx, dy, 1.0);
    return normal;
}

float calculate_shadow(vec3 norm, vec3 l) {
    // perspective divide
    vec3 projected_pos = frag_pos_light_space.xyz / frag_pos_light_space.w;
    // Transform to [0 - 1] range
    projected_pos = projected_pos * 0.5 + 0.5;
    float closest_depth = texture(depth_map, projected_pos.xy).r;
    float current_depth = projected_pos.z;
    float bias = max(0.05 * (1 - dot(norm, l)), 0.005);
    float shadow = closest_depth < current_depth - bias ? 1.0 : 0.0;
    return shadow;
}

void main() {
    vec3 ambient = ambient_alpha * texture(ambient_map, frag_tex_coords).rgb;

    // Calculate normal
    vec3 norm = normalize(frag_normal);
    if (material.has_bump_map) {
        norm = calculate_normal_from_bump();
        norm = normalize(TBN * norm);
    } else if (material.has_normal_map) {
        norm = texture(bump_map, frag_tex_coords).rgb;
        norm = 2.0 * norm - 1.0;
        norm = normalize(TBN * norm);
    }

    // Calculate diffuse
    vec3 l = normalize(light.position - frag_pos);
    float lambert = clamp(dot(norm, l), 0.0, 1.0);
    vec3 diffuse = material.diffuse * texture(diffuse_map, frag_tex_coords).rgb;

    // Calculate specular
    vec3 v = normalize(eye - frag_pos);
    vec3 h = normalize(l + v);
    float spec_factor = clamp(dot(h, norm), 0.0, 1.0);
    float Ks;
    if (material.has_specular_map) {
        Ks = texture(specular_map, frag_tex_coords).g;
    } else {
        Ks = material.specular.x;
    }
    float specular_exponent = max(material.specular_exponent, 40);
    vec3 specular_intensity = (
        vec3(1.0, 1.0, 1.0) * Ks * pow(spec_factor, specular_exponent)
    );

    float shadow = calculate_shadow(norm, l);
    vec3 color = light.color * (
        ambient * diffuse +
        (
            (1.0 - shadow) * (
                (1.0 - ambient_alpha) * lambert * diffuse + specular_intensity
            )
        )
    );
    vec3 result = clamp(color, 0.0, 1.0);
    final_color = vec4(result, 1.0);
}
