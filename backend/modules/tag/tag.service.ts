import { bounds, list, type Page } from "../../utils/pagination.js";
import { tagRepository } from "./tag.repository.js";

export const listTags = (page: Page) =>
  list(page, tagRepository.findAll(bounds(page)), tagRepository.count);

export const getTag = tagRepository.findById;
export const createTag = tagRepository.create;
export const updateTag = tagRepository.update;
export const deleteTag = tagRepository.delete;
