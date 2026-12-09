import { ClientError, gql } from 'graphql-request';
import { graphqlClient, getServerGraphqlClient } from '@/lib/graphql-client';

export type CurrentUser = {
  id: string;
  email: string;
  organization: { id: string; name: string } | null;
};

const LOGIN_MUTATION = gql`
  mutation Login($email: String!, $password: String!) {
    login(input: { email: $email, password: $password }) {
      user {
        id
        email
        organization {
          id
          name
        }
      }
    }
  }
`;

const LOGOUT_MUTATION = gql`
  mutation Logout {
    logout
  }
`;

const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      organization {
        id
        name
      }
    }
  }
`;

export async function login(email: string, password: string): Promise<CurrentUser> {
  const data = await graphqlClient.request<{ login: { user: CurrentUser } }>(LOGIN_MUTATION, {
    email,
    password
  });
  return data.login.user;
}

export async function logout(): Promise<void> {
  await graphqlClient.request(LOGOUT_MUTATION);
}

/** Client-side current-user check (e.g. for the sidebar user menu). */
export async function me(): Promise<CurrentUser | null> {
  try {
    const data = await graphqlClient.request<{ me: CurrentUser }>(ME_QUERY);
    return data.me;
  } catch {
    return null;
  }
}

type SessionResult =
  | { status: 'authenticated'; user: CurrentUser }
  | { status: 'signed-out' | 'unavailable' };

/** Server-side current-user check, forwarding the incoming request's cookie. */
export async function meServer(): Promise<SessionResult> {
  try {
    const client = await getServerGraphqlClient();
    const { me: user } = await client.request<{ me: CurrentUser }>({
      document: ME_QUERY,
      signal: AbortSignal.timeout(10_000)
    });
    return { status: 'authenticated', user };
  } catch (error) {
    if (error instanceof ClientError) {
      const { status, errors } = error.response;
      if (
        status === 401 ||
        (status === 200 && errors?.some(({ extensions }) => extensions?.code === 'UNAUTHENTICATED'))
      ) {
        return { status: 'signed-out' };
      }
    }
    return { status: 'unavailable' };
  }
}
