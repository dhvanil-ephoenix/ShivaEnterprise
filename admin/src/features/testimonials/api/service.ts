import { graphqlClient } from '@/lib/graphql-client';

export type TestimonialInput = {
  name: string;
  location: string;
  description: string;
  rating: number;
  imageKey?: string | null;
};

export type Testimonial = Omit<TestimonialInput, 'imageKey'> & { id: string; imageUrl: string | null };

const fields = 'id name location description rating imageUrl';

export async function listTestimonials(signal?: AbortSignal) {
  const result = await graphqlClient.request<{ testimonials: Testimonial[] }>({
    document: `query { testimonials { ${fields} } }`,
    signal
  });
  return result.testimonials;
}

export async function saveTestimonial(id: string | null, input: TestimonialInput) {
  const result = await graphqlClient.request<{ saveTestimonial: Testimonial }>(
    `mutation SaveTestimonial($id: String, $input: TestimonialInput!) {
      saveTestimonial(id: $id, input: $input) { ${fields} }
    }`,
    { id, input }
  );
  return result.saveTestimonial;
}

export async function deleteTestimonial(id: string) {
  await graphqlClient.request('mutation DeleteTestimonial($id: String!) { deleteTestimonial(id: $id) }', { id });
}
