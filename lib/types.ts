export type Member = {
  id: string;
  name: string;
  avatar: string | null;
};

export type DbMember = {
  id: string;
  name: string;
  phone: string;
  avatarFile: string | null;
  position: number;
};

export type Category = {
  id: string;
  position: number;
  name: string;
  hint: string;
};

export type Pick = {
  categoryId: string;
  votedFor: string;
};

export type VotingStatus = 'open' | 'closed';
